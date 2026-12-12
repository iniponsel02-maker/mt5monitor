"use client";

import {
  ColorType,
  createChart,
  HistogramSeries,
  type IChartApi,
  type ISeriesApi,
  type Time,
} from "lightweight-charts";
import { useEffect, useRef } from "react";
import { useTheme } from "@/components/theme-provider";
import { formatCurrency } from "@/lib/format";
import type {
  DailyPerformancePointDTO,
  PerformanceSummaryDTO,
} from "@/types/dashboard";

interface DailyProfitSectionProps {
  summary?: PerformanceSummaryDTO;
  history?: DailyPerformancePointDTO[];
  compact?: boolean;
}

function profitColor(val: number): string {
  if (val > 0) return "text-[#10B981]";
  if (val < 0) return "text-[#F43F5E]";
  return "text-[var(--text-primary)]";
}

function winRateLabel(trades: number, wins: number): string {
  if (trades === 0) return "0 trades";
  const pct = Math.round((wins / trades) * 100);
  return `${trades} trades · ${pct}% win`;
}

export function DailyProfitSection({
  summary,
  history = [],
  compact = false,
}: DailyProfitSectionProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Histogram"> | null>(null);
  const { theme } = useTheme();

  const hasHistory = history.length > 0;

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !hasHistory) return;

    const isLight = theme === "light";

    const chart = createChart(container, {
      layout: {
        background: {
          type: ColorType.Solid,
          color: isLight ? "#FFFFFF" : "#121215",
        },
        textColor: isLight ? "#52525B" : "#A1A1AA",
        fontFamily: "var(--font-geist-mono), monospace",
        fontSize: 11,
      },
      grid: {
        vertLines: { color: isLight ? "#F1F5F9" : "#18181B" },
        horzLines: { color: isLight ? "#F1F5F9" : "#18181B" },
      },
      rightPriceScale: {
        borderColor: isLight ? "#E2E8F0" : "#27272A",
      },
      timeScale: {
        borderColor: isLight ? "#E2E8F0" : "#27272A",
      },
      height: compact ? 180 : 210,
      width: container.clientWidth,
    });

    const series = chart.addSeries(HistogramSeries, {
      base: 0,
      title: "Daily P/L",
    });

    chartRef.current = chart;
    seriesRef.current = series;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) {
          chart.applyOptions({ width: entry.contentRect.width });
        }
      }
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, [theme, hasHistory, compact]);

  useEffect(() => {
    const chart = chartRef.current;
    const series = seriesRef.current;
    if (!chart || !series || history.length === 0) return;

    series.setData(
      history.map((item) => ({
        time: item.date as Time,
        value: item.realizedProfit,
        color: item.realizedProfit >= 0 ? "#10B981" : "#F43F5E",
      })),
    );
    chart.timeScale().fitContent();
  }, [history]);

  const cards = [
    {
      label: "Today",
      value: summary?.todayProfit ?? 0,
      sub: winRateLabel(summary?.todayTrades ?? 0, summary?.todayWins ?? 0),
    },
    {
      label: "Yesterday",
      value: summary?.yesterdayProfit ?? 0,
      sub: winRateLabel(
        summary?.yesterdayTrades ?? 0,
        summary?.yesterdayWins ?? 0,
      ),
    },
    {
      label: "7 Days",
      value: summary?.profit7d ?? 0,
      sub: "Realized P/L",
    },
    {
      label: "30 Days",
      value: summary?.profit30d ?? 0,
      sub: "Realized P/L",
    },
    {
      label: "60 Days",
      value: summary?.profit60d ?? 0,
      sub: "Realized P/L",
    },
  ];

  return (
    <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
          Closed Profit History (Today – 60D)
        </h2>
        <span className="font-mono text-[11px] text-[var(--text-muted)]">
          UTC Daily
        </span>
      </div>

      <div
        className={
          compact
            ? "grid grid-cols-2 gap-2"
            : "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
        }
      >
        {cards.map((card, idx) => (
          <div
            key={card.label}
            className={`rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 ${
              compact && idx === cards.length - 1 ? "col-span-2" : ""
            }`}
          >
            <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
              {card.label}
            </p>
            <p
              className={`mt-1 font-mono text-base font-semibold tabular-nums ${profitColor(
                card.value,
              )}`}
            >
              {summary ? formatCurrency(card.value, "USD", true) : "—"}
            </p>
            <p className="mt-0.5 font-mono text-[10px] tabular-nums text-[var(--text-muted)]">
              {card.sub}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-4">
        {!hasHistory ? (
          <div className="flex h-[180px] items-center justify-center rounded border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs text-[var(--text-muted)]">
            No closed trades recorded in the last 60 days yet.
          </div>
        ) : (
          <div ref={containerRef} className="w-full" />
        )}
      </div>
    </section>
  );
}
