# 03. DATABASE SCHEMA SPECIFICATION (PRISMA + POSTGRESQL)

## 1. Design Principles
- Use `Decimal` or `Float` carefully: Use `Float` for high-frequency tick metrics (`currentPrice`, `profit`) to keep JSON serialization fast, and `String` for MT5 `accountNumber` and `ticket` IDs (since 64-bit MT5 ticket numbers exceed standard 32-bit integers).
- Index `accountId` and `recordedAt` for fast dashboard reads.

## 2. Complete `prisma/schema.prisma`

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Role {
  ADMIN
  VIEWER
}

model User {
  id           String          @id @default(cuid())
  name         String
  email        String          @unique
  passwordHash String
  role         Role            @default(VIEWER)
  createdAt    DateTime        @default(now())
  updatedAt    DateTime        @updatedAt
  accounts     AccountAccess[]
}

model TradingAccount {
  id            String           @id @default(cuid())
  accountNumber String           @unique // MT5 Login ID as String
  alias         String?          // Custom label set by Admin
  broker        String
  server        String
  currency      String           @default("USD")
  leverage      Int              @default(100)
  
  // Live State (Updated via UPSERT every 3s)
  balance       Float            @default(0)
  equity        Float            @default(0)
  margin        Float            @default(0)
  freeMargin    Float            @default(0)
  marginLevel   Float            @default(0)
  floatingPl    Float            @default(0)
  isConnected   Boolean          @default(false) // Broker connection state inside MT5
  lastUpdated   DateTime         @default(now())

  positions     LivePosition[]
  snapshots     EquitySnapshot[]
  users         AccountAccess[]
}

model AccountAccess {
  id               String         @id @default(cuid())
  userId           String
  tradingAccountId String
  user             User           @relation(fields: [userId], references: [id], onDelete: Cascade)
  tradingAccount   TradingAccount @relation(fields: [tradingAccountId], references: [id], onDelete: Cascade)

  @@unique([userId, tradingAccountId])
}

model LivePosition {
  id               String         @id @default(cuid())
  ticket           String         // MT5 Position Ticket ID
  tradingAccountId String
  symbol           String
  type             String         // "BUY" or "SELL"
  volume           Float
  openPrice        Float
  currentPrice     Float
  sl               Float          @default(0)
  tp               Float          @default(0)
  swap             Float          @default(0)
  profit           Float          @default(0)
  openTime         DateTime

  tradingAccount   TradingAccount @relation(fields: [tradingAccountId], references: [id], onDelete: Cascade)

  @@unique([tradingAccountId, ticket])
  @@index([tradingAccountId])
}

model EquitySnapshot {
  id               String         @id @default(cuid())
  tradingAccountId String
  balance          Float
  equity           Float
  floatingPl       Float
  recordedAt       DateTime       @default(now())

  tradingAccount   TradingAccount @relation(fields: [tradingAccountId], references: [id], onDelete: Cascade)

  @@index([tradingAccountId, recordedAt])
}
```
