"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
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
): Promise<DashboardResponseDTO> {
  const params = new URLSearchParams({ timeframe });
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

  const { data, isFetching, isLoading, isError } = useQuery({
    queryKey: ["dashboard", timeframe, selectedAccountId],
    queryFn: () => fetchDashboard(timeframe, selectedAccountId),
    refetchInterval: 3000,
    refetchIntervalInBackground: false,
  });

  const accounts: TradingAccountDTO[] = data?.accounts ?? [];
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
        data={data}
        isFetching={isFetching}
        isLoading={isLoading}
        isError={isError}
        selectedAccountId={selectedAccountId}
        onSelectAccount={setSelectedAccountId}
        timeframe={timeframe}
        onTimeframeChange={setTimeframe}
        accounts={accounts}
        positions={positions}
      />

      <DesktopDashboard
        user={user}
        data={data}
        isFetching={isFetching}
        isLoading={isLoading}
        isError={isError}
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
