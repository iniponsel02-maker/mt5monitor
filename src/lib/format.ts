export function formatCurrency(
  value: number,
  currency = "USD",
  showSign = false,
): string {
  const absFormatted = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(value));

  if (value < 0) {
    return `-${absFormatted}`;
  }
  if (showSign && value > 0) {
    return `+${absFormatted}`;
  }
  return absFormatted;
}

export function formatPrice(value: number): string {
  if (value === 0) return "—";
  const decimals = Math.abs(value) < 10 ? 5 : 2;
  return value.toFixed(decimals);
}

export function formatLots(volume: number): string {
  return volume.toFixed(2);
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`;
}

export function formatTimeAgo(isoString: string, serverTimeIso?: string): string {
  const nowMs = serverTimeIso ? new Date(serverTimeIso).getTime() : Date.now();
  const diffSec = Math.max(
    0,
    Math.floor((nowMs - new Date(isoString).getTime()) / 1000),
  );

  if (diffSec < 5) return "just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}
