import { z } from "zod";

export const positionSchema = z.object({
  ticket: z.string().min(1),
  symbol: z.string().min(1),
  type: z.enum(["BUY", "SELL"]),
  volume: z.number().nonnegative(),
  openPrice: z.number(),
  currentPrice: z.number(),
  sl: z.number().default(0),
  tp: z.number().default(0),
  swap: z.number().default(0),
  profit: z.number(),
  openTime: z.string().datetime({ offset: true }),
});

export const dailyPerformanceIngestSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  realizedProfit: z.number(),
  tradesCount: z.number().int().nonnegative(),
  winCount: z.number().int().nonnegative(),
});

export const accountIngestSchema = z.object({
  accountNumber: z.string().min(1),
  broker: z.string().trim().min(1).catch("Unknown"),
  server: z.string().trim().min(1).catch("Unknown"),
  currency: z.string().trim().min(1).default("USD"),
  leverage: z.number().int().nonnegative().default(100),
  isConnected: z.boolean(),
  balance: z.number(),
  equity: z.number(),
  margin: z.number(),
  freeMargin: z.number(),
  marginLevel: z.number(),
  floatingPl: z.number(),
  positions: z.array(positionSchema),
  dailyPerformances: z.array(dailyPerformanceIngestSchema).optional(),
});

export const ingestPayloadSchema = z.object({
  timestamp: z.string().datetime({ offset: true }),
  saveSnapshot: z.boolean().default(false),
  accounts: z.array(accountIngestSchema),
});

export type IngestPayload = z.infer<typeof ingestPayloadSchema>;
export type AccountIngest = z.infer<typeof accountIngestSchema>;
export type PositionIngest = z.infer<typeof positionSchema>;
export type DailyPerformanceIngest = z.infer<
  typeof dailyPerformanceIngestSchema
>;
