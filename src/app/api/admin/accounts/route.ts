import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

// GET /api/admin/accounts â€” list all trading accounts (admin only)
export async function GET(_request: NextRequest) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const accounts = await prisma.tradingAccount.findMany({
    orderBy: { accountNumber: "asc" },
    select: {
      id: true,
      accountNumber: true,
      alias: true,
      broker: true,
      server: true,
      currency: true,
      balance: true,
      equity: true,
      isConnected: true,
      lastUpdated: true,
      _count: {
        select: { positions: true, snapshots: true },
      },
    },
  });

  return NextResponse.json({ accounts });
}
