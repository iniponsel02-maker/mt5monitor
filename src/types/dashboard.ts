export interface LivePositionDTO {
  id: string;
  ticket: string;
  tradingAccountId: string;
  accountNumber: string;
  accountAlias: string | null;
  symbol: string;
  type: "BUY" | "SELL";
  volume: number;
  openPrice: number;
  currentPrice: number;
  sl: number;
  tp: number;
  swap: number;
  profit: number;
  openTime: string;
}

export interface TradingAccountDTO {
  id: string;
  accountNumber: string;
  alias: string | null;
  broker: string;
  server: string;
  currency: string;
  leverage: number;
  balance: number;
  equity: number;
  margin: number;
  freeMargin: number;
  marginLevel: number;
  floatingPl: number;
  isConnected: boolean;
  isOnline: boolean;
  lastUpdated: string;
  positions: LivePositionDTO[];
}

export interface EquityPointDTO {
  time: number; // Unix timestamp in seconds for Lightweight Charts
  balance: number;
  equity: number;
}

export interface DashboardSummaryDTO {
  totalBalance: number;
  totalEquity: number;
  totalFloatingPl: number;
  activeAccounts: number;
  totalAccounts: number;
  totalOpenPositions: number;
}

export interface DashboardResponseDTO {
  serverTime: string;
  summary: DashboardSummaryDTO;
  accounts: TradingAccountDTO[];
  equityCurve: EquityPointDTO[];
}
