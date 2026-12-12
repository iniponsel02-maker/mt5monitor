import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import type {
  DailyPerformancePointDTO,
  DashboardResponseDTO,
  EquityPointDTO,
  PerformanceSummaryDTO,
  TradingAccountDTO,
} from "@/types/dashboard";

const ONLINE_THRESHOLD_MS = 15_000;
const DAY_MS = 24 * 60 * 60 * 1000;

const TIMEFRAME_MS: Record<string, number> = {
  "24H": DAY_MS,
  "7D": 7 * DAY_MS,
  "30D": 30 * DAY_MS,
};

function utcDateStr(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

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
  const scopedIds =
    selectedAccountId && permittedIds.includes(selectedAccountId)
      ? [selectedAccountId]
      : permittedIds;

  const sixtyDaysAgoStr = utcDateStr(nowMs - 59 * DAY_MS);

  const [snapshots, dailyRows] =
    includeCurve && scopedIds.length > 0
      ? await Promise.all([
          prisma.equitySnapshot.findMany({
            where: {
              tradingAccountId: { in: scopedIds },
              recordedAt: { gte: since },
            },
            select: {
              recordedAt: true,
              balance: true,
              equity: true,
            },
            orderBy: { recordedAt: "asc" },
          }),
          prisma.dailyPerformance.findMany({
            where: {
              tradingAccountId: { in: scopedIds },
              date: { gte: sixtyDaysAgoStr },
            },
            select: {
              date: true,
              realizedProfit: true,
              tradesCount: true,
              winCount: true,
            },
            orderBy: { date: "asc" },
          }),
        ])
      : [[], []];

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

  let performanceSummary: PerformanceSummaryDTO | undefined;
  let dailyHistory: DailyPerformancePointDTO[] | undefined;

  if (includeCurve) {
    const byDate = new Map<string, DailyPerformancePointDTO>();
    for (const row of dailyRows) {
      const existing = byDate.get(row.date) ?? {
        date: row.date,
        realizedProfit: 0,
        tradesCount: 0,
        winCount: 0,
      };
      byDate.set(row.date, {
        date: row.date,
        realizedProfit: Number(
          (existing.realizedProfit + row.realizedProfit).toFixed(2),
        ),
        tradesCount: existing.tradesCount + row.tradesCount,
        winCount: existing.winCount + row.winCount,
      });
    }

    dailyHistory = Array.from(byDate.values()).sort((a, b) =>
      a.date.localeCompare(b.date),
    );

    const todayStr = utcDateStr(nowMs);
    const yesterdayStr = utcDateStr(nowMs - DAY_MS);
    const d7Str = utcDateStr(nowMs - 6 * DAY_MS);
    const d30Str = utcDateStr(nowMs - 29 * DAY_MS);

    const todayRow = byDate.get(todayStr);
    const yesterdayRow = byDate.get(yesterdayStr);

    let profit7d = 0;
    let profit30d = 0;
    let profit60d = 0;

    for (const item of dailyHistory) {
      profit60d += item.realizedProfit;
      if (item.date >= d30Str) profit30d += item.realizedProfit;
      if (item.date >= d7Str) profit7d += item.realizedProfit;
    }

    performanceSummary = {
      todayProfit: todayRow?.realizedProfit ?? 0,
      todayTrades: todayRow?.tradesCount ?? 0,
      todayWins: todayRow?.winCount ?? 0,
      yesterdayProfit: yesterdayRow?.realizedProfit ?? 0,
      yesterdayTrades: yesterdayRow?.tradesCount ?? 0,
      yesterdayWins: yesterdayRow?.winCount ?? 0,
      profit7d: Number(profit7d.toFixed(2)),
      profit30d: Number(profit30d.toFixed(2)),
      profit60d: Number(profit60d.toFixed(2)),
    };
  }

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
    ...(performanceSummary ? { performanceSummary } : {}),
    ...(dailyHistory ? { dailyHistory } : {}),
  };

  return NextResponse.json(response, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}
