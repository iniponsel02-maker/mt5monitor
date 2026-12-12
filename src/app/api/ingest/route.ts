import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ingestPayloadSchema } from "@/lib/validations/ingest";

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const SIXTY_DAYS_MS = 60 * 24 * 60 * 60 * 1000;

function isValidAgentSecret(authHeader: string | null): boolean {
  const expectedSecret = process.env.AGENT_API_SECRET;
  if (!expectedSecret || !authHeader) {
    return false;
  }

  const prefix = "Bearer ";
  if (!authHeader.startsWith(prefix)) {
    return false;
  }

  const providedSecret = authHeader.slice(prefix.length);
  const expectedBuf = Buffer.from(expectedSecret, "utf8");
  const providedBuf = Buffer.from(providedSecret, "utf8");

  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }

  return timingSafeEqual(expectedBuf, providedBuf);
}

export async function POST(request: NextRequest) {
  if (!isValidAgentSecret(request.headers.get("authorization"))) {
    return NextResponse.json(
      { error: "Invalid agent secret" },
      { status: 401 },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Validation failed", details: [{ message: "Invalid JSON body" }] },
      { status: 400 },
    );
  }

  const parsed = ingestPayloadSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 400 },
    );
  }

  const { timestamp, saveSnapshot, accounts } = parsed.data;
  const now = new Date();
  const snapshotTime = new Date(timestamp);

  try {
    await prisma.$transaction(async (tx) => {
      for (const account of accounts) {
        const tradingAccount = await tx.tradingAccount.upsert({
          where: { accountNumber: account.accountNumber },
          create: {
            accountNumber: account.accountNumber,
            broker: account.broker,
            server: account.server,
            currency: account.currency,
            leverage: account.leverage,
            balance: account.balance,
            equity: account.equity,
            margin: account.margin,
            freeMargin: account.freeMargin,
            marginLevel: account.marginLevel,
            floatingPl: account.floatingPl,
            isConnected: account.isConnected,
            lastUpdated: now,
          },
          update: {
            broker: account.broker,
            server: account.server,
            currency: account.currency,
            leverage: account.leverage,
            balance: account.balance,
            equity: account.equity,
            margin: account.margin,
            freeMargin: account.freeMargin,
            marginLevel: account.marginLevel,
            floatingPl: account.floatingPl,
            isConnected: account.isConnected,
            lastUpdated: now,
          },
        });

        const activeTickets = account.positions.map((pos) => pos.ticket);

        await tx.livePosition.deleteMany({
          where: {
            tradingAccountId: tradingAccount.id,
            ticket: { notIn: activeTickets },
          },
        });

        await Promise.all(
          account.positions.map((pos) => {
            const openTime = new Date(pos.openTime);
            return tx.livePosition.upsert({
              where: {
                tradingAccountId_ticket: {
                  tradingAccountId: tradingAccount.id,
                  ticket: pos.ticket,
                },
              },
              create: {
                ticket: pos.ticket,
                tradingAccountId: tradingAccount.id,
                symbol: pos.symbol,
                type: pos.type,
                volume: pos.volume,
                openPrice: pos.openPrice,
                currentPrice: pos.currentPrice,
                sl: pos.sl,
                tp: pos.tp,
                swap: pos.swap,
                profit: pos.profit,
                openTime,
              },
              update: {
                symbol: pos.symbol,
                type: pos.type,
                volume: pos.volume,
                openPrice: pos.openPrice,
                currentPrice: pos.currentPrice,
                sl: pos.sl,
                tp: pos.tp,
                swap: pos.swap,
                profit: pos.profit,
                openTime,
              },
            });
          }),
        );

        if (saveSnapshot) {
          await tx.equitySnapshot.create({
            data: {
              tradingAccountId: tradingAccount.id,
              balance: account.balance,
              equity: account.equity,
              floatingPl: account.floatingPl,
              recordedAt: snapshotTime,
            },
          });
        }

        if (account.dailyPerformances && account.dailyPerformances.length > 0) {
          await Promise.all(
            account.dailyPerformances.map((dp) =>
              tx.dailyPerformance.upsert({
                where: {
                  tradingAccountId_date: {
                    tradingAccountId: tradingAccount.id,
                    date: dp.date,
                  },
                },
                create: {
                  tradingAccountId: tradingAccount.id,
                  date: dp.date,
                  realizedProfit: dp.realizedProfit,
                  tradesCount: dp.tradesCount,
                  winCount: dp.winCount,
                },
                update: {
                  realizedProfit: dp.realizedProfit,
                  tradesCount: dp.tradesCount,
                  winCount: dp.winCount,
                },
              }),
            ),
          );
        }
      }

      if (saveSnapshot) {
        const cutoff = new Date(now.getTime() - THIRTY_DAYS_MS);
        await tx.equitySnapshot.deleteMany({
          where: { recordedAt: { lt: cutoff } },
        });
      }

      const hasPerfUpdates = accounts.some(
        (acc) => acc.dailyPerformances && acc.dailyPerformances.length > 0,
      );
      if (hasPerfUpdates) {
        const cutoffDateStr = new Date(now.getTime() - SIXTY_DAYS_MS)
          .toISOString()
          .slice(0, 10);
        await tx.dailyPerformance.deleteMany({
          where: { date: { lt: cutoffDateStr } },
        });
      }
    }, { maxWait: 5000, timeout: 15000 });

    return NextResponse.json({
      status: "ok",
      processed: accounts.length,
    });
  } catch (error) {
    console.error("Failed to ingest MT5 data:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
