"use client";

import { Activity, LogOut, Settings } from "lucide-react";
import { signOut } from "next-auth/react";
import Link from "next/link";
import { DailyProfitSection } from "@/components/dashboard/daily-profit-section";
import {
  EquityChart,
  type Timeframe,
} from "@/components/dashboard/equity-chart";
import { SymbolExposure } from "@/components/dashboard/symbol-exposure";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  formatCurrency,
  formatLots,
  formatPercent,
  formatPrice,
  formatTimeAgo,
} from "@/lib/format";
import type {
  DashboardResponseDTO,
  LivePositionDTO,
  TradingAccountDTO,
} from "@/types/dashboard";

interface DesktopDashboardProps {
  user: {
    name: string;
    email: string;
    role: "ADMIN" | "VIEWER";
  };
  data: DashboardResponseDTO | undefined;
  isFetching: boolean;
  isLoading: boolean;
  isError: boolean;
  selectedAccountId: string | null;
  onSelectAccount: (id: string | null) => void;
  timeframe: Timeframe;
  onTimeframeChange: (tf: Timeframe) => void;
  accounts: TradingAccountDTO[];
  positions: LivePositionDTO[];
}

export function DesktopDashboard({
  user,
  data,
  isFetching,
  isLoading,
  isError,
  selectedAccountId,
  onSelectAccount,
  timeframe,
  onTimeframeChange,
  accounts,
  positions,
}: DesktopDashboardProps) {
  const summary = data?.summary ?? {
    totalBalance: 0,
    totalEquity: 0,
    totalFloatingPl: 0,
    activeAccounts: 0,
    totalAccounts: 0,
    totalOpenPositions: 0,
  };

  const selectedAccount = selectedAccountId
    ? accounts.find((a) => a.id === selectedAccountId) ?? null
    : null;

  function toggleAccount(id: string) {
    onSelectAccount(selectedAccountId === id ? null : id);
  }

  return (
    <div className="hidden min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] md:block">
      {/* Sticky Desktop Top Bar */}
      <header className="sticky top-0 z-30 h-14 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4">
          <div className="flex items-center gap-2.5">
            <Activity className="h-4 w-4 text-emerald-500" />
            <span className="text-sm font-semibold tracking-tight">
              MT5 MONITOR
            </span>
            <span
              title={isFetching ? "Syncing..." : "Live 3s polling"}
              className="flex items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isError
                    ? "bg-rose-500"
                    : isFetching
                      ? "animate-ping bg-[#22C55E]"
                      : "bg-[#22C55E]"
                }`}
              />
              LIVE
            </span>
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Filter by account"
              value={selectedAccountId ?? ""}
              onChange={(e) => onSelectAccount(e.target.value || null)}
              className="h-8 max-w-[220px] rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 text-xs text-[var(--text-primary)] focus:border-[#52525B] focus:outline-none"
            >
              <option value="">All Accounts ({accounts.length})</option>
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.alias
                    ? `${acc.alias} (${acc.accountNumber})`
                    : acc.accountNumber}
                </option>
              ))}
            </select>

            <ThemeToggle />

            {user.role === "ADMIN" && (
              <Link
                href="/admin"
                className="flex h-8 items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
              >
                <Settings className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                Admin
              </Link>
            )}

            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/login" })}
              title={`Sign out (${user.email})`}
              className="flex h-8 items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Exit
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-4 p-4">
        {selectedAccount && (
          <div className="flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs">
            <span className="text-[var(--text-primary)]">
              Filtered view:{" "}
              <strong className="font-semibold">
                {selectedAccount.alias || `#${selectedAccount.accountNumber}`}
              </strong>{" "}
              <span className="font-mono text-[var(--text-secondary)]">
                (#{selectedAccount.accountNumber})
              </span>
            </span>
            <button
              type="button"
              onClick={() => onSelectAccount(null)}
              className="rounded border border-emerald-500/40 bg-[var(--bg-surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            >
              Show All Accounts
            </button>
          </div>
        )}

        {/* 4-Column KPI Strip */}
        <section className="grid grid-cols-4 gap-3">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
              Total Balance
            </p>
            <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[var(--text-primary)]">
              {isLoading ? "—" : formatCurrency(summary.totalBalance)}
            </p>
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
              Total Equity
            </p>
            <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[var(--text-primary)]">
              {isLoading ? "—" : formatCurrency(summary.totalEquity)}
            </p>
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
              Floating P/L
            </p>
            <p
              className={`mt-1 font-mono text-xl font-semibold tabular-nums ${
                summary.totalFloatingPl > 0
                  ? "text-[#10B981]"
                  : summary.totalFloatingPl < 0
                    ? "text-[#F43F5E]"
                    : "text-[var(--text-primary)]"
              }`}
            >
              {isLoading
                ? "—"
                : formatCurrency(summary.totalFloatingPl, "USD", true)}
            </p>
            {!isLoading && summary.totalBalance > 0 && (
              <p
                className={`mt-0.5 font-mono text-[11px] tabular-nums ${
                  summary.totalFloatingPl < 0
                    ? "text-[#F43F5E]"
                    : "text-[var(--text-muted)]"
                }`}
              >
                DD{" "}
                {summary.totalFloatingPl < 0
                  ? `${((summary.totalFloatingPl / summary.totalBalance) * 100).toFixed(2)}%`
                  : "0.00%"}
              </p>
            )}
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
              Active Terminals
            </p>
            <p className="mt-1 font-mono text-xl font-semibold tabular-nums text-[var(--text-primary)]">
              {isLoading
                ? "—"
                : `${summary.activeAccounts} / ${summary.totalAccounts} Online`}
            </p>
          </div>
        </section>

        {/* Account Cards Grid */}
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Connected Terminals
            </h2>
            {selectedAccountId && (
              <button
                type="button"
                onClick={() => onSelectAccount(null)}
                className="text-xs text-[var(--text-secondary)] underline-offset-2 hover:text-[var(--text-primary)] hover:underline"
              >
                Reset filter
              </button>
            )}
          </div>

          {accounts.length === 0 && !isLoading ? (
            <div className="rounded-lg border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-center text-xs text-[var(--text-muted)]">
              No trading accounts available. Waiting for local MT5 agent push or
              admin assignment.
            </div>
          ) : (
            <div
              className={`grid gap-3 ${
                accounts.length === 4
                  ? "grid-cols-2 xl:grid-cols-4"
                  : "grid-cols-2 lg:grid-cols-3"
              }`}
            >
              {accounts.map((acc) => {
                const isSelected = selectedAccountId === acc.id;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => toggleAccount(acc.id)}
                    className={`rounded-lg border p-4 text-left transition-colors ${
                      isSelected
                        ? "border-emerald-500/60 bg-[var(--bg-hover)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                          {acc.alias || acc.accountNumber}
                        </p>
                        <p className="truncate font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
                          #{acc.accountNumber} · {acc.broker}
                        </p>
                      </div>

                      <span
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${
                          acc.isOnline
                            ? "bg-emerald-500/10 text-[#10B981]"
                            : "bg-[var(--bg-hover)] text-[var(--text-muted)]"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            acc.isOnline ? "bg-[#22C55E]" : "bg-[#71717A]"
                          }`}
                        />
                        {acc.isOnline ? "ONLINE" : "OFFLINE"}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-y-2 text-xs">
                      <div>
                        <span className="block text-[11px] text-[var(--text-secondary)]">
                          Balance
                        </span>
                        <span className="font-mono font-medium tabular-nums text-[var(--text-primary)]">
                          {formatCurrency(acc.balance, acc.currency)}
                        </span>
                      </div>

                      <div className="text-right">
                        <span className="block text-[11px] text-[var(--text-secondary)]">
                          Equity
                        </span>
                        <span className="font-mono font-medium tabular-nums text-[var(--text-primary)]">
                          {formatCurrency(acc.equity, acc.currency)}
                        </span>
                      </div>

                      <div>
                        <span className="block text-[11px] text-[var(--text-secondary)]">
                          Margin Level
                        </span>
                        <span className="font-mono tabular-nums text-[var(--text-secondary)]">
                          {formatPercent(acc.marginLevel)}
                        </span>
                      </div>

                      <div className="text-right">
                        <span className="block text-[11px] text-[var(--text-secondary)]">
                          Floating P/L
                        </span>
                        <span
                          className={`font-mono font-semibold tabular-nums ${
                            acc.floatingPl > 0
                              ? "text-[#10B981]"
                              : acc.floatingPl < 0
                                ? "text-[#F43F5E]"
                                : "text-[var(--text-primary)]"
                          }`}
                        >
                          {formatCurrency(acc.floatingPl, acc.currency, true)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2 text-[11px] text-[var(--text-muted)]">
                      <div className="flex items-center gap-2">
                        <span>{acc.positions.length} open</span>
                        {acc.isOnline && !acc.isConnected && (
                          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] text-amber-500">
                            BROKER DC
                          </span>
                        )}
                        {acc.marginLevel > 0 && acc.marginLevel < 200 && (
                          <span className="rounded bg-rose-500/15 px-1.5 py-0.5 font-mono text-[10px] text-rose-500">
                            LOW MARGIN
                          </span>
                        )}
                      </div>
                      <span className="font-mono tabular-nums">
                        {formatTimeAgo(acc.lastUpdated, data?.serverTime)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Live Open Positions */}
        {positions.length > 0 && (
          <SymbolExposure positions={positions} />
        )}

        {/* High-Density Institutional Open Positions Table */}
        <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              Live Open Positions
            </h2>
            <span className="font-mono text-xs tabular-nums text-[var(--text-secondary)]">
              {positions.length} active
            </span>
          </div>

          {positions.length === 0 ? (
            <div className="p-8 text-center text-xs text-[var(--text-muted)]">
              No open positions across selected accounts.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="sticky top-0 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                  <tr>
                    <th className="px-4 py-2.5">Account</th>
                    <th className="px-4 py-2.5">Ticket</th>
                    <th className="px-4 py-2.5">Symbol</th>
                    <th className="px-4 py-2.5">Type</th>
                    <th className="px-4 py-2.5 text-right">Lots</th>
                    <th className="px-4 py-2.5 text-right">Open</th>
                    <th className="px-4 py-2.5 text-right">Current</th>
                    <th className="px-4 py-2.5 text-right">SL / TP</th>
                    <th className="px-4 py-2.5 text-right">Swap</th>
                    <th className="px-4 py-2.5 text-right">Profit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {positions.map((pos) => (
                    <tr
                      key={pos.id}
                      className="transition-colors hover:bg-[var(--bg-hover)]"
                    >
                      <td className="whitespace-nowrap px-4 py-2.5 text-[var(--text-secondary)]">
                        {pos.accountAlias || `#${pos.accountNumber}`}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 font-mono tabular-nums text-[var(--text-muted)]">
                        {pos.ticket}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 font-semibold text-[var(--text-primary)]">
                        {pos.symbol}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5">
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                            pos.type === "BUY"
                              ? "bg-emerald-500/10 text-[#10B981]"
                              : "bg-rose-500/10 text-[#F43F5E]"
                          }`}
                        >
                          {pos.type}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono tabular-nums text-[var(--text-primary)]">
                        {formatLots(pos.volume)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono tabular-nums text-[var(--text-secondary)]">
                        {formatPrice(pos.openPrice)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono tabular-nums text-[var(--text-primary)]">
                        {formatPrice(pos.currentPrice)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono tabular-nums text-[var(--text-muted)]">
                        {formatPrice(pos.sl)} / {formatPrice(pos.tp)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right font-mono tabular-nums text-[var(--text-secondary)]">
                        {formatCurrency(pos.swap, "USD", true)}
                      </td>
                      <td
                        className={`whitespace-nowrap px-4 py-2.5 text-right font-mono font-semibold tabular-nums ${
                          pos.profit > 0
                            ? "text-[#10B981]"
                            : pos.profit < 0
                              ? "text-[#F43F5E]"
                              : "text-[var(--text-primary)]"
                        }`}
                      >
                        {formatCurrency(pos.profit, "USD", true)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Equity Curve Chart */}
        <EquityChart
          data={data?.equityCurve ?? []}
          timeframe={timeframe}
          onTimeframeChange={onTimeframeChange}
          liveBalance={summary.totalBalance}
          liveEquity={summary.totalEquity}
        />

        {/* Closed Profit History (Today - 60D) */}
        <DailyProfitSection
          summary={data?.performanceSummary}
          history={data?.dailyHistory}
        />
      </main>
    </div>
  );
}
