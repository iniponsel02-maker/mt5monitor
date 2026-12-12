import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import type {
  DashboardResponseDTO,
  EquityPointDTO,
  TradingAccountDTO,
} from "@/types/dashboard";

const ONLINE_THRESHOLD_MS = 15_000;

const TIMEFRAME_MS: Record<string, number> = {
  "24H": 24 * 60 * 60 * 1000,
  "7D": 7 * 24 * 60 * 60 * 1000,
  "30D": 30 * 24 * 60 * 60 * 1000,
};

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = request.nextUrl;
  const timeframeParam = searchParams.get("timeframe") ?? "24H";
  const selectedAccountId = searchParams.get("accountId");
  const includeCurve = searchParams.get("includeCurve") !== "0";
  const windowMs = TIMEFRAME_MS[timeframeParam] ?? TIMEFRAME_MS["24H"];

  const now = new Date();
  const nowMs = now.getTime();
  const since = new Date(nowMs - windowMs);

  const accountWhere =
    session.user.role === "ADMIN"
      ? {}
      : {
          users: {
            some: {
              userId: session.user.id,
            },
          },
        };

  const accounts = await prisma.tradingAccount.findMany({
    where: accountWhere,
    orderBy: [{ accountNumber: "asc" }],
    include: {
      positions: {
        orderBy: { openTime: "desc" },
      },
    },
  });

  const permittedIds = accounts.map((a) => a.id);
  const snapshotAccountIds =
    selectedAccountId && permittedIds.includes(selectedAccountId)
      ? [selectedAccountId]
      : permittedIds;

  const snapshots =
    includeCurve && snapshotAccountIds.length > 0
      ? await prisma.equitySnapshot.findMany({
          where: {
            tradingAccountId: { in: snapshotAccountIds },
            recordedAt: { gte: since },
          },
          select: {
            recordedAt: true,
            balance: true,
            equity: true,
          },
          orderBy: { recordedAt: "asc" },
        })
      : [];

  // Bucket snapshots by 5-minute intervals to aggregate multi-account curves cleanly
  const buckets = new Map<number, { balance: number; equity: number }>();
  for (const snap of snapshots) {
    const bucketSec = Math.floor(snap.recordedAt.getTime() / 1000 / 300) * 300;
    const prev = buckets.get(bucketSec) ?? { balance: 0, equity: 0 };
    buckets.set(bucketSec, {
      balance: Number((prev.balance + snap.balance).toFixed(2)),
      equity: Number((prev.equity + snap.equity).toFixed(2)),
    });
  }

  const equityCurve: EquityPointDTO[] = Array.from(buckets.entries())
    .sort(([a], [b]) => a - b)
    .map(([time, values]) => ({
      time,
      balance: values.balance,
      equity: values.equity,
    }));

  const accountDtos: TradingAccountDTO[] = accounts.map((acc) => ({
    id: acc.id,
    accountNumber: acc.accountNumber,
    alias: acc.alias,
    broker: acc.broker,
    server: acc.server,
    currency: acc.currency,
    leverage: acc.leverage,
    balance: acc.balance,
    equity: acc.equity,
    margin: acc.margin,
    freeMargin: acc.freeMargin,
    marginLevel: acc.marginLevel,
    floatingPl: acc.floatingPl,
    isConnected: acc.isConnected,
    isOnline: nowMs - acc.lastUpdated.getTime() < ONLINE_THRESHOLD_MS,
    lastUpdated: acc.lastUpdated.toISOString(),
    positions: acc.positions.map((pos) => ({
      id: pos.id,
      ticket: pos.ticket,
      tradingAccountId: pos.tradingAccountId,
      accountNumber: acc.accountNumber,
      accountAlias: acc.alias,
      symbol: pos.symbol,
      type: pos.type === "SELL" ? "SELL" : "BUY",
      volume: pos.volume,
      openPrice: pos.openPrice,
      currentPrice: pos.currentPrice,
      sl: pos.sl,
      tp: pos.tp,
      swap: pos.swap,
      profit: pos.profit,
      openTime: pos.openTime.toISOString(),
    })),
  }));

  const scopedAccounts =
    selectedAccountId && permittedIds.includes(selectedAccountId)
      ? accountDtos.filter((a) => a.id === selectedAccountId)
      : accountDtos;

  const summary = scopedAccounts.reduce(
    (acc, item) => {
      acc.totalBalance += item.balance;
      acc.totalEquity += item.equity;
      acc.totalFloatingPl += item.floatingPl;
      if (item.isOnline) acc.activeAccounts += 1;
      acc.totalAccounts += 1;
      acc.totalOpenPositions += item.positions.length;
      return acc;
    },
    {
      totalBalance: 0,
      totalEquity: 0,
      totalFloatingPl: 0,
      activeAccounts: 0,
      totalAccounts: 0,
      totalOpenPositions: 0,
    },
  );

  const response: DashboardResponseDTO = {
    serverTime: now.toISOString(),
    summary: {
      ...summary,
      totalBalance: Number(summary.totalBalance.toFixed(2)),
      totalEquity: Number(summary.totalEquity.toFixed(2)),
      totalFloatingPl: Number(summary.totalFloatingPl.toFixed(2)),
    },
    accounts: accountDtos,
    equityCurve,
  };

  return NextResponse.json(response, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}
