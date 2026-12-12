"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { DesktopDashboard } from "@/components/dashboard/desktop-dashboard";
import type { Timeframe } from "@/components/dashboard/equity-chart";
import { MobileDashboard } from "@/components/dashboard/mobile-dashboard";
import type {
  DashboardResponseDTO,
  LivePositionDTO,
  TradingAccountDTO,
} from "@/types/dashboard";

interface DashboardClientProps {
  user: {
    name: string;
    email: string;
    role: "ADMIN" | "VIEWER";
  };
}

async function fetchDashboard(
  timeframe: Timeframe,
  accountId: string | null,
  includeCurve: boolean,
): Promise<DashboardResponseDTO> {
  const params = new URLSearchParams({
    timeframe,
    includeCurve: includeCurve ? "1" : "0",
  });
  if (accountId) {
    params.set("accountId", accountId);
  }
  const res = await fetch(`/api/dashboard?${params.toString()}`, {
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Dashboard fetch failed (${res.status})`);
  }
  return res.json();
}

export function DashboardClient({ user }: DashboardClientProps) {
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(
    null,
  );
  const [timeframe, setTimeframe] = useState<Timeframe>("24H");

  // Live 3-second poll skips heavy EquitySnapshot & DailyPerformance reads
  const liveQuery = useQuery({
    queryKey: ["dashboard-live", selectedAccountId],
    queryFn: () => fetchDashboard(timeframe, selectedAccountId, false),
    refetchInterval: 3000,
    refetchIntervalInBackground: false,
  });

  // Historical curve & 60-day closed profit summary refresh every 60 seconds
  const curveQuery = useQuery({
    queryKey: ["dashboard-curve", timeframe, selectedAccountId],
    queryFn: () => fetchDashboard(timeframe, selectedAccountId, true),
    staleTime: 30_000,
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
  });

  const mergedData = useMemo<DashboardResponseDTO | undefined>(() => {
    if (!liveQuery.data) return undefined;
    const baseCurve = curveQuery.data?.equityCurve ?? [];
    const liveTimeSec = Math.floor(
      new Date(liveQuery.data.serverTime).getTime() / 1000,
    );
    const lastHistTime =
      baseCurve.length > 0 ? baseCurve[baseCurve.length - 1].time : 0;

    // Append live Balance & Equity point so both curves move every 3s with zero DB writes
    const liveCurve =
      liveQuery.data.summary.totalAccounts > 0
        ? [
            ...baseCurve,
            {
              time: Math.max(liveTimeSec, lastHistTime + 1),
              balance: liveQuery.data.summary.totalBalance,
              equity: liveQuery.data.summary.totalEquity,
            },
          ]
        : baseCurve;

    return {
      ...liveQuery.data,
      equityCurve: liveCurve,
      performanceSummary: curveQuery.data?.performanceSummary,
      dailyHistory: curveQuery.data?.dailyHistory,
    };
  }, [liveQuery.data, curveQuery.data]);

  const accounts: TradingAccountDTO[] = mergedData?.accounts ?? [];
  const visibleAccounts = selectedAccountId
    ? accounts.filter((a) => a.id === selectedAccountId)
    : accounts;

  const positions: LivePositionDTO[] = visibleAccounts
    .flatMap((a) => a.positions)
    .sort(
      (a, b) =>
        new Date(b.openTime).getTime() - new Date(a.openTime).getTime(),
    );

  return (
    <>
      <MobileDashboard
        user={user}
        data={mergedData}
        isFetching={liveQuery.isFetching}
        isLoading={liveQuery.isLoading}
        isError={liveQuery.isError}
        selectedAccountId={selectedAccountId}
        onSelectAccount={setSelectedAccountId}
        timeframe={timeframe}
        onTimeframeChange={setTimeframe}
        accounts={accounts}
        positions={positions}
      />

      <DesktopDashboard
        user={user}
        data={mergedData}
        isFetching={liveQuery.isFetching}
        isLoading={liveQuery.isLoading}
        isError={liveQuery.isError}
        selectedAccountId={selectedAccountId}
        onSelectAccount={setSelectedAccountId}
        timeframe={timeframe}
        onTimeframeChange={setTimeframe}
        accounts={accounts}
        positions={positions}
      />
    </>
  );
}
