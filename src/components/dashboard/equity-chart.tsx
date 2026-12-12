"use client";

import {
  AreaSeries,
  ColorType,
  createChart,
  type IChartApi,
  type ISeriesApi,
  LineSeries,
  type UTCTimestamp,
} from "lightweight-charts";
import { useEffect, useRef, useState } from "react";
import { useTheme } from "@/components/theme-provider";
import { formatCurrency } from "@/lib/format";
import type { EquityPointDTO } from "@/types/dashboard";

export type Timeframe = "24H" | "7D" | "30D";

interface EquityChartProps {
  data: EquityPointDTO[];
  timeframe: Timeframe;
  onTimeframeChange: (tf: Timeframe) => void;
  liveBalance?: number;
  liveEquity?: number;
}

const TIMEFRAMES: Timeframe[] = ["24H", "7D", "30D"];

export function EquityChart({
  data,
  timeframe,
  onTimeframeChange,
  liveBalance,
  liveEquity,
}: EquityChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const equitySeriesRef = useRef<ISeriesApi<"Area"> | null>(null);
  const balanceSeriesRef = useRef<ISeriesApi<"Line"> | null>(null);
  const lastTimeframeRef = useRef<Timeframe>(timeframe);
  const hasFittedRef = useRef(false);

  const { theme } = useTheme();
  const [showEquity, setShowEquity] = useState(true);
  const [showBalance, setShowBalance] = useState(true);

  const hasData = data.length > 0;

  // Create chart instance once per theme & data availability
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !hasData) return;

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
        timeVisible: true,
        secondsVisible: true,
      },
      crosshair: {
        vertLine: {
          color: isLight ? "#CBD5E1" : "#3F3F46",
          width: 1,
          style: 2,
        },
        horzLine: {
          color: isLight ? "#CBD5E1" : "#3F3F46",
          width: 1,
          style: 2,
        },
      },
      height: 260,
      width: container.clientWidth,
    });

    const equitySeries = chart.addSeries(AreaSeries, {
      lineColor: "#10B981",
      topColor: isLight
        ? "rgba(16, 185, 129, 0.24)"
        : "rgba(16, 185, 129, 0.20)",
      bottomColor: "rgba(16, 185, 129, 0.0)",
      lineWidth: 2,
      title: "Equity",
    });

    const balanceSeries = chart.addSeries(LineSeries, {
      color: "#3B82F6",
      lineWidth: 2,
      lineStyle: 0,
      title: "Balance",
    });

    chartRef.current = chart;
    equitySeriesRef.current = equitySeries;
    balanceSeriesRef.current = balanceSeries;
    hasFittedRef.current = false;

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
      equitySeriesRef.current = null;
      balanceSeriesRef.current = null;
    };
  }, [theme, hasData]);

  // Smoothly update series data every 3s without recreating the chart
  useEffect(() => {
    const chart = chartRef.current;
    const equitySeries = equitySeriesRef.current;
    const balanceSeries = balanceSeriesRef.current;
    if (!chart || !equitySeries || !balanceSeries || data.length === 0) return;

    equitySeries.applyOptions({ visible: showEquity });
    balanceSeries.applyOptions({ visible: showBalance });

    equitySeries.setData(
      data.map((pt) => ({
        time: pt.time as UTCTimestamp,
        value: pt.equity,
      })),
    );

    balanceSeries.setData(
      data.map((pt) => ({
        time: pt.time as UTCTimestamp,
        value: pt.balance,
      })),
    );

    if (!hasFittedRef.current || lastTimeframeRef.current !== timeframe) {
      chart.timeScale().fitContent();
      hasFittedRef.current = true;
      lastTimeframeRef.current = timeframe;
    }
  }, [data, showEquity, showBalance, timeframe]);

  const latestPoint = data[data.length - 1];
  const displayEquity = liveEquity ?? latestPoint?.equity;
  const displayBalance = liveBalance ?? latestPoint?.balance;

  return (
    <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Balance &amp; Equity Curve
          </h2>

          <div className="flex items-center gap-2 text-[11px]">
            <button
              type="button"
              onClick={() => setShowEquity((v) => !v)}
              className={`flex items-center gap-1.5 rounded border px-2 py-0.5 transition-opacity ${
                showEquity
                  ? "border-emerald-500/40 bg-emerald-500/10 text-[var(--text-primary)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] opacity-60"
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-[#10B981]" />
              <span>Equity</span>
              {displayEquity !== undefined && (
                <span className="font-mono tabular-nums text-[#10B981]">
                  {formatCurrency(displayEquity)}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowBalance((v) => !v)}
              className={`flex items-center gap-1.5 rounded border px-2 py-0.5 transition-opacity ${
                showBalance
                  ? "border-blue-500/40 bg-blue-500/10 text-[var(--text-primary)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] opacity-60"
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-[#3B82F6]" />
              <span>Balance</span>
              {displayBalance !== undefined && (
                <span className="font-mono tabular-nums text-[#3B82F6]">
                  {formatCurrency(displayBalance)}
                </span>
              )}
            </button>
          </div>
        </div>

        <div className="inline-flex rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5">
          {TIMEFRAMES.map((tf) => {
            const active = timeframe === tf;
            return (
              <button
                key={tf}
                type="button"
                onClick={() => onTimeframeChange(tf)}
                className={`rounded px-2.5 py-1 font-mono text-xs tabular-nums transition-colors ${
                  active
                    ? "bg-[var(--bg-hover)] text-[var(--text-primary)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {tf}
              </button>
            );
          })}
        </div>
      </div>

      {!hasData ? (
        <div className="flex h-[260px] items-center justify-center rounded border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs text-[var(--text-muted)]">
          Waiting for initial equity &amp; balance data...
        </div>
      ) : (
        <div ref={containerRef} className="w-full" />
      )}
    </section>
  );
}
