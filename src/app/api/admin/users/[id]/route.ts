import { Prisma } from "@prisma/client";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

const updateUserSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  role: z.enum(["ADMIN", "VIEWER"]).optional(),
  accountIds: z.array(z.string()).optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = updateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 400 },
    );
  }

  if (id === session.user.id && parsed.data.role === "VIEWER") {
    return NextResponse.json(
      { error: "Cannot demote your own admin account" },
      { status: 400 },
    );
  }

  try {
    const updated = await prisma.$transaction(async (tx) => {
      if (parsed.data.accountIds !== undefined) {
        await tx.accountAccess.deleteMany({ where: { userId: id } });
        if (parsed.data.accountIds.length > 0) {
          await tx.accountAccess.createMany({
            data: parsed.data.accountIds.map((tradingAccountId) => ({
              userId: id,
              tradingAccountId,
            })),
          });
        }
      }

      return tx.user.update({
        where: { id },
        data: {
          ...(parsed.data.name !== undefined
            ? { name: parsed.data.name.trim() }
            : {}),
          ...(parsed.data.role !== undefined ? { role: parsed.data.role } : {}),
        },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          accounts: { select: { tradingAccountId: true } },
        },
      });
    });

    return NextResponse.json({
      id: updated.id,
      name: updated.name,
      email: updated.email,
      role: updated.role,
      accountIds: updated.accounts.map((a) => a.tradingAccountId),
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    throw error;
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  if (id === session.user.id) {
    return NextResponse.json(
      { error: "Cannot delete your own account" },
      { status: 400 },
    );
  }

  try {
    await prisma.user.delete({ where: { id } });
    return NextResponse.json({ status: "deleted" });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }
    throw error;
  }
}
