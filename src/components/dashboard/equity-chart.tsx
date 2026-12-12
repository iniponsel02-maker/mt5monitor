"use client";

import {
  AreaSeries,
  ColorType,
  createChart,
  LineSeries,
  type UTCTimestamp,
} from "lightweight-charts";
import { useEffect, useRef } from "react";
import { useTheme } from "@/components/theme-provider";
import type { EquityPointDTO } from "@/types/dashboard";

export type Timeframe = "24H" | "7D" | "30D";

interface EquityChartProps {
  data: EquityPointDTO[];
  timeframe: Timeframe;
  onTimeframeChange: (tf: Timeframe) => void;
}

const TIMEFRAMES: Timeframe[] = ["24H", "7D", "30D"];

export function EquityChart({
  data,
  timeframe,
  onTimeframeChange,
}: EquityChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { theme } = useTheme();

  useEffect(() => {
    const container = containerRef.current;
    if (!container || data.length === 0) return;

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
        secondsVisible: false,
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
        ? "rgba(16, 185, 129, 0.25)"
        : "rgba(16, 185, 129, 0.22)",
      bottomColor: "rgba(16, 185, 129, 0.0)",
      lineWidth: 2,
      title: "Equity",
    });

    const balanceSeries = chart.addSeries(LineSeries, {
      color: "#71717A",
      lineWidth: 1,
      lineStyle: 2,
      title: "Balance",
    });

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

    chart.timeScale().fitContent();

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        chart.applyOptions({ width: entry.contentRect.width });
      }
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
      chart.remove();
    };
  }, [data, theme]);

  return (
    <section className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Equity Curve
          </h2>
          <div className="flex items-center gap-3 text-[11px] text-[var(--text-secondary)]">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#10B981]" />
              Equity
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-3 border-t border-dashed border-[#71717A]" />
              Balance
            </span>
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

      {data.length === 0 ? (
        <div className="flex h-[260px] items-center justify-center rounded border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs text-[var(--text-muted)]">
          No equity snapshots recorded in this timeframe yet.
        </div>
      ) : (
        <div ref={containerRef} className="w-full" />
      )}
    </section>
  );
}
