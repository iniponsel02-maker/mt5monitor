import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

if (!process.env.DATABASE_URL) {
  try {
    process.loadEnvFile?.();
  } catch {
    // Ignore when .env is absent (e.g., production env vars already loaded)
  }
}

const prisma = new PrismaClient();

async function main() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@mt5monitor.local";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "Admin123!";
  const adminName = process.env.SEED_ADMIN_NAME || "Master Admin";

  const passwordHash = await bcrypt.hash(adminPassword, 12);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: adminName,
      passwordHash,
      role: Role.ADMIN,
    },
    create: {
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: Role.ADMIN,
    },
  });

  console.log(`Seeded ADMIN user: ${admin.email} (id: ${admin.id})`);

  const shouldSeedDemo =
    process.argv.includes("--demo") || process.env.SEED_DEMO === "true";

  if (!shouldSeedDemo) {
    return;
  }

  const now = new Date();
  const demoAccounts = [
    {
      accountNumber: "51092834",
      alias: "PropFirm - Phase 1",
      broker: "Exness-MT5Real",
      server: "Exness-MT5Real14",
      currency: "USD",
      leverage: 500,
      balance: 10500.5,
      equity: 10620.75,
      margin: 210.0,
      freeMargin: 10410.75,
      marginLevel: 5057.5,
      floatingPl: 120.25,
      isConnected: true,
      positions: [
        {
          ticket: "192837465",
          symbol: "XAUUSD",
          type: "BUY",
          volume: 0.1,
          openPrice: 2650.4,
          currentPrice: 2662.42,
          sl: 2640.0,
          tp: 2680.0,
          swap: -1.2,
          profit: 120.2,
          openTime: new Date(now.getTime() - 3 * 60 * 60 * 1000),
        },
      ],
    },
    {
      accountNumber: "88401290",
      alias: "Main Swing Account",
      broker: "ICMarketsSC",
      server: "ICMarketsSC-MT5-4",
      currency: "USD",
      leverage: 200,
      balance: 15000.0,
      equity: 14789.25,
      margin: 450.0,
      freeMargin: 14339.25,
      marginLevel: 3286.5,
      floatingPl: -210.75,
      isConnected: true,
      positions: [
        {
          ticket: "774129001",
          symbol: "EURUSD",
          type: "SELL",
          volume: 0.5,
          openPrice: 1.0542,
          currentPrice: 1.0578,
          sl: 1.061,
          tp: 1.045,
          swap: 1.85,
          profit: -180.0,
          openTime: new Date(now.getTime() - 6 * 60 * 60 * 1000),
        },
        {
          ticket: "774129044",
          symbol: "GBPUSD",
          type: "BUY",
          volume: 0.25,
          openPrice: 1.2735,
          currentPrice: 1.2722,
          sl: 1.268,
          tp: 1.284,
          swap: -0.75,
          profit: -30.75,
          openTime: new Date(now.getTime() - 90 * 60 * 1000),
        },
      ],
    },
  ];

  for (const acc of demoAccounts) {
    const account = await prisma.tradingAccount.upsert({
      where: { accountNumber: acc.accountNumber },
      update: {
        alias: acc.alias,
        broker: acc.broker,
        server: acc.server,
        currency: acc.currency,
        leverage: acc.leverage,
        balance: acc.balance,
        equity: acc.equity,
        margin: acc.margin,
        freeMargin: acc.freeMargin,
        marginLevel: acc.marginLevel,
        floatingPl: acc.floatingPl,
        isConnected: acc.isConnected,
        lastUpdated: now,
      },
      create: {
        accountNumber: acc.accountNumber,
        alias: acc.alias,
        broker: acc.broker,
        server: acc.server,
        currency: acc.currency,
        leverage: acc.leverage,
        balance: acc.balance,
        equity: acc.equity,
        margin: acc.margin,
        freeMargin: acc.freeMargin,
        marginLevel: acc.marginLevel,
        floatingPl: acc.floatingPl,
        isConnected: acc.isConnected,
        lastUpdated: now,
      },
    });

    for (const pos of acc.positions) {
      await prisma.livePosition.upsert({
        where: {
          tradingAccountId_ticket: {
            tradingAccountId: account.id,
            ticket: pos.ticket,
          },
        },
        update: pos,
        create: {
          ...pos,
          tradingAccountId: account.id,
        },
      });
    }

    const existingSnapshots = await prisma.equitySnapshot.count({
      where: { tradingAccountId: account.id },
    });

    if (existingSnapshots === 0) {
      const points = 24;
      for (let i = points; i >= 0; i--) {
        const recordedAt = new Date(now.getTime() - i * 30 * 60 * 1000);
        const drift = Math.sin(i * 0.45) * 120 - i * 8;
        await prisma.equitySnapshot.create({
          data: {
            tradingAccountId: account.id,
            balance: Number((acc.balance - i * 5).toFixed(2)),
            equity: Number((acc.equity + drift).toFixed(2)),
            floatingPl: Number((acc.floatingPl + drift).toFixed(2)),
            recordedAt,
          },
        });
      }
    }
  }

  console.log("Seeded demo trading accounts, positions, and equity snapshots.");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
