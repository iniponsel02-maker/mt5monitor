"use client";

import {
  Activity,
  BarChart3,
  CandlestickChart,
  LogOut,
  Settings,
  Wallet,
} from "lucide-react";
import { signOut } from "next-auth/react";
import Link from "next/link";
import { useState } from "react";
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

type MobileTab = "overview" | "positions" | "accounts" | "menu";

interface MobileDashboardProps {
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

export function MobileDashboard({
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
}: MobileDashboardProps) {
  const [activeTab, setActiveTab] = useState<MobileTab>("overview");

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

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] pb-20 text-[var(--text-primary)] md:hidden">
      {/* Compact Android-Style Top App Bar */}
      <header className="sticky top-0 z-30 flex h-12 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/95 px-4 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-emerald-500" />
          <span className="text-sm font-semibold tracking-tight">
            {activeTab === "overview" && "Portfolio"}
            {activeTab === "positions" && `Positions (${positions.length})`}
            {activeTab === "accounts" && `Terminals (${accounts.length})`}
            {activeTab === "menu" && "Account"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle compact />
          <span className="flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-0.5 font-mono text-[10px] tabular-nums text-[var(--text-secondary)]">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isError
                  ? "bg-rose-500"
                  : isFetching
                    ? "animate-ping bg-[#22C55E]"
                    : "bg-[#22C55E]"
              }`}
            />
            {summary.activeAccounts}/{summary.totalAccounts} LIVE
          </span>
        </div>
      </header>

      {/* Tab Content */}
      <main className="space-y-4 p-4">
        {selectedAccount && (activeTab === "overview" || activeTab === "positions") && (
          <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs">
            <span className="truncate text-[var(--text-primary)]">
              Filtered:{" "}
              <strong className="font-semibold">
                {selectedAccount.alias || `#${selectedAccount.accountNumber}`}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => onSelectAccount(null)}
              className="shrink-0 rounded border border-emerald-500/40 bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-primary)]"
            >
              Show All
            </button>
          </div>
        )}

        {activeTab === "overview" && (
          <>
            {/* Hero Portfolio Balance/Equity Card */}
            <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                  Total Equity
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-xs font-semibold tabular-nums ${
                    summary.totalFloatingPl > 0
                      ? "bg-emerald-500/10 text-[#10B981]"
                      : summary.totalFloatingPl < 0
                        ? "bg-rose-500/10 text-[#F43F5E]"
                        : "bg-[var(--bg-hover)] text-[var(--text-secondary)]"
                  }`}
                >
                  {isLoading
                    ? "—"
                    : formatCurrency(summary.totalFloatingPl, "USD", true)}
                </span>
              </div>

              <p className="mt-1 font-mono text-3xl font-semibold tracking-tight tabular-nums text-[var(--text-primary)]">
                {isLoading ? "—" : formatCurrency(summary.totalEquity)}
              </p>

              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
                <div>
                  <span className="block text-[11px] text-[var(--text-muted)]">
                    Balance
                  </span>
                  <span className="font-mono font-medium tabular-nums text-[var(--text-primary)]">
                    {isLoading ? "—" : formatCurrency(summary.totalBalance)}
                  </span>
                </div>
                <div className="text-center">
                  <span className="block text-[11px] text-[var(--text-muted)]">
                    Drawdown
                  </span>
                  <span
                    className={`font-mono font-medium tabular-nums ${
                      summary.totalFloatingPl < 0
                        ? "text-[#F43F5E]"
                        : "text-[var(--text-primary)]"
                    }`}
                  >
                    {isLoading || summary.totalBalance <= 0
                      ? "0.00%"
                      : summary.totalFloatingPl < 0
                        ? `${((summary.totalFloatingPl / summary.totalBalance) * 100).toFixed(2)}%`
                        : "0.00%"}
                  </span>
                </div>
                <div className="text-right">
                  <span className="block text-[11px] text-[var(--text-muted)]">
                    Open Trades
                  </span>
                  <span className="font-mono font-medium tabular-nums text-[var(--text-primary)]">
                    {isLoading ? "—" : summary.totalOpenPositions}
                  </span>
                </div>
              </div>
            </section>

            {/* Quick Swipeable Account Pills/Cards */}
            {accounts.length > 0 && (
              <section>
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Accounts
                  </h2>
                  {selectedAccountId && (
                    <button
                      type="button"
                      onClick={() => onSelectAccount(null)}
                      className="text-[11px] text-emerald-500"
                    >
                      Show all
                    </button>
                  )}
                </div>
                <div className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-1">
                  {accounts.map((acc) => {
                    const selected = selectedAccountId === acc.id;
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() =>
                          onSelectAccount(selected ? null : acc.id)
                        }
                        className={`min-w-[210px] snap-start rounded-xl border p-3 text-left transition-colors ${
                          selected
                            ? "border-emerald-500/60 bg-[var(--bg-hover)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
                            {acc.alias || `#${acc.accountNumber}`}
                          </span>
                          <span
                            className={`h-2 w-2 shrink-0 rounded-full ${
                              acc.isOnline ? "bg-[#22C55E]" : "bg-[#71717A]"
                            }`}
                          />
                        </div>
                        <p className="mt-2 font-mono text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                          {formatCurrency(acc.equity, acc.currency)}
                        </p>
                        <p
                          className={`mt-0.5 font-mono text-xs tabular-nums ${
                            acc.floatingPl > 0
                              ? "text-[#10B981]"
                              : acc.floatingPl < 0
                                ? "text-[#F43F5E]"
                                : "text-[var(--text-secondary)]"
                          }`}
                        >
                          {formatCurrency(acc.floatingPl, acc.currency, true)}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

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
              compact
            />
          </>
        )}

        {activeTab === "positions" && (
          <>
            {/* Filter Chips */}
            {accounts.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => onSelectAccount(null)}
                  className={`shrink-0 rounded-full border px-3 py-1 text-xs transition-colors ${
                    selectedAccountId === null
                      ? "border-[var(--text-primary)] bg-[var(--text-primary)] font-medium text-[var(--bg-canvas)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                  }`}
                >
                  All
                </button>
                {accounts.map((acc) => {
                  const active = selectedAccountId === acc.id;
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => onSelectAccount(active ? null : acc.id)}
                      className={`shrink-0 rounded-full border px-3 py-1 text-xs transition-colors ${
                        active
                          ? "border-[var(--text-primary)] bg-[var(--text-primary)] font-medium text-[var(--bg-canvas)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                      }`}
                    >
                      {acc.alias || `#${acc.accountNumber}`}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Stacked Native Position Cards */}
            {positions.length > 0 && (
              <SymbolExposure positions={positions} />
            )}

            {positions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-xs text-[var(--text-muted)]">
                No open positions right now.
              </div>
            ) : (
              <div className="space-y-2.5">
                {positions.map((pos) => (
                  <div
                    key={pos.id}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[var(--text-primary)]">
                          {pos.symbol}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                            pos.type === "BUY"
                              ? "bg-emerald-500/10 text-[#10B981]"
                              : "bg-rose-500/10 text-[#F43F5E]"
                          }`}
                        >
                          {pos.type}
                        </span>
                        <span className="font-mono text-xs tabular-nums text-[var(--text-secondary)]">
                          {formatLots(pos.volume)}
                        </span>
                      </div>

                      <span
                        className={`font-mono text-sm font-semibold tabular-nums ${
                          pos.profit > 0
                            ? "text-[#10B981]"
                            : pos.profit < 0
                              ? "text-[#F43F5E]"
                              : "text-[var(--text-primary)]"
                        }`}
                      >
                        {formatCurrency(pos.profit, "USD", true)}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center justify-between font-mono text-xs tabular-nums text-[var(--text-secondary)]">
                      <span>
                        {formatPrice(pos.openPrice)} →{" "}
                        {formatPrice(pos.currentPrice)}
                      </span>
                      <span className="text-[var(--text-muted)]">
                        SL {formatPrice(pos.sl)} / TP {formatPrice(pos.tp)}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2 text-[11px] text-[var(--text-muted)]">
                      <span>{pos.accountAlias || `#${pos.accountNumber}`}</span>
                      <span className="font-mono tabular-nums">
                        #{pos.ticket}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === "accounts" && (
          <div className="space-y-3">
            {accounts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-xs text-[var(--text-muted)]">
                No trading accounts available.
              </div>
            ) : (
              accounts.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => {
                    onSelectAccount(acc.id);
                    setActiveTab("positions");
                  }}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left transition-colors active:bg-[var(--bg-hover)]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        {acc.alias || acc.accountNumber}
                      </p>
                      <p className="font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
                        #{acc.accountNumber} · {acc.broker}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-medium uppercase ${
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

                  <div className="mt-3 grid grid-cols-2 gap-y-2.5 border-t border-[var(--border-subtle)] pt-3 text-xs">
                    <div>
                      <span className="block text-[11px] text-[var(--text-muted)]">
                        Balance
                      </span>
                      <span className="font-mono font-medium tabular-nums">
                        {formatCurrency(acc.balance, acc.currency)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="block text-[11px] text-[var(--text-muted)]">
                        Equity
                      </span>
                      <span className="font-mono font-medium tabular-nums">
                        {formatCurrency(acc.equity, acc.currency)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-[var(--text-muted)]">
                        Free Margin
                      </span>
                      <span className="font-mono tabular-nums text-[var(--text-secondary)]">
                        {formatCurrency(acc.freeMargin, acc.currency)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="block text-[11px] text-[var(--text-muted)]">
                        Margin Level
                      </span>
                      <span className="font-mono tabular-nums text-[var(--text-secondary)]">
                        {formatPercent(acc.marginLevel)}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2 text-[11px] text-[var(--text-muted)]">
                    <div className="flex items-center gap-1.5">
                      <span className="text-emerald-500">
                        {acc.positions.length} open · View →
                      </span>
                      {acc.isOnline && !acc.isConnected && (
                        <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[9px] text-amber-500">
                          BROKER DC
                        </span>
                      )}
                      {acc.marginLevel > 0 && acc.marginLevel < 200 && (
                        <span className="rounded bg-rose-500/15 px-1.5 py-0.5 font-mono text-[9px] text-rose-500">
                          LOW MARGIN
                        </span>
                      )}
                    </div>
                    <span className="font-mono tabular-nums">
                      {formatTimeAgo(acc.lastUpdated, data?.serverTime)}
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        )}

        {activeTab === "menu" && (
          <div className="space-y-3">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                {user.name}
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                {user.email}
              </p>
              <span className="mt-2 inline-block rounded bg-[var(--bg-hover)] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--text-primary)]">
                {user.role}
              </span>
            </div>

            {user.role === "ADMIN" && (
              <Link
                href="/admin"
                className="flex w-full items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-sm font-medium text-[var(--text-primary)] active:bg-[var(--bg-hover)]"
              >
                <span className="flex items-center gap-2.5">
                  <Settings className="h-4 w-4 text-[var(--text-secondary)]" />
                  Admin Settings
                </span>
                <span className="text-xs text-[var(--text-muted)]">→</span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="flex w-full items-center gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm font-medium text-rose-500 active:bg-rose-500/20"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        )}
      </main>

      {/* Fixed Android-Style Bottom Navigation Bar */}
      <nav className="fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-4 border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)]/95 backdrop-blur-md">
        <button
          type="button"
          onClick={() => setActiveTab("overview")}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] ${
            activeTab === "overview"
              ? "text-[#10B981]"
              : "text-[var(--text-muted)]"
          }`}
        >
          <BarChart3 className="h-5 w-5" />
          <span>Overview</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("positions")}
          className={`relative flex flex-col items-center justify-center gap-1 text-[11px] ${
            activeTab === "positions"
              ? "text-[#10B981]"
              : "text-[var(--text-muted)]"
          }`}
        >
          <CandlestickChart className="h-5 w-5" />
          <span>Positions</span>
          {positions.length > 0 && (
            <span className="absolute right-5 top-2 rounded-full bg-[var(--bg-surface)] px-1.5 font-mono text-[9px] tabular-nums text-[var(--text-primary)] ring-1 ring-[var(--border-subtle)]">
              {positions.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("accounts")}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] ${
            activeTab === "accounts"
              ? "text-[#10B981]"
              : "text-[var(--text-muted)]"
          }`}
        >
          <Wallet className="h-5 w-5" />
          <span>Terminals</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("menu")}
          className={`flex flex-col items-center justify-center gap-1 text-[11px] ${
            activeTab === "menu" ? "text-[#10B981]" : "text-[var(--text-muted)]"
          }`}
        >
          <Settings className="h-5 w-5" />
          <span>Account</span>
        </button>
      </nav>
    </div>
  );
}
