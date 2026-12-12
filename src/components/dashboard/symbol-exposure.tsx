"use client";

import { useMemo } from "react";
import { formatCurrency, formatLots } from "@/lib/format";
import type { LivePositionDTO } from "@/types/dashboard";

interface SymbolSummary {
  symbol: string;
  buyLots: number;
  sellLots: number;
  netProfit: number;
  count: number;
}

export function SymbolExposure({
  positions,
}: {
  positions: LivePositionDTO[];
}) {
  const exposures = useMemo<SymbolSummary[]>(() => {
    const map = new Map<string, SymbolSummary>();
    for (const pos of positions) {
      const current = map.get(pos.symbol) ?? {
        symbol: pos.symbol,
        buyLots: 0,
        sellLots: 0,
        netProfit: 0,
        count: 0,
      };
      if (pos.type === "BUY") {
        current.buyLots += pos.volume;
      } else {
        current.sellLots += pos.volume;
      }
      current.netProfit += pos.profit;
      current.count += 1;
      map.set(pos.symbol, current);
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [positions]);

  if (exposures.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {exposures.map((item) => (
        <div
          key={item.symbol}
          className="flex items-center gap-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px]"
        >
          <span className="font-semibold text-[var(--text-primary)]">
            {item.symbol}
          </span>
          {item.buyLots > 0 && (
            <span className="font-mono tabular-nums text-[#10B981]">
              B {formatLots(item.buyLots)}
            </span>
          )}
          {item.sellLots > 0 && (
            <span className="font-mono tabular-nums text-[#F43F5E]">
              S {formatLots(item.sellLots)}
            </span>
          )}
          <span
            className={`font-mono font-semibold tabular-nums ${
              item.netProfit > 0
                ? "text-[#10B981]"
                : item.netProfit < 0
                  ? "text-[#F43F5E]"
                  : "text-[var(--text-secondary)]"
            }`}
          >
            {formatCurrency(item.netProfit, "USD", true)}
          </span>
        </div>
      ))}
    </div>
  );
}
