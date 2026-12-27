import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });

  const wallet = await prisma.$transaction(async (tx) => {
    const current = await tx.creditWallet.upsert({
      where: { userId: session.user.id },
      create: { userId: session.user.id },
      update: {},
      select: { id: true, availableCredits: true, reservedCredits: true }
    });
    const bonus = await tx.creditTransaction.createMany({
      data: [{
        walletId: current.id,
        type: "SIGNUP_BONUS",
        availableDelta: 10,
        reservedDelta: 0,
        description: "Bonus de bienvenue bêta",
        idempotencyKey: "signup-bonus:" + session.user.id,
        referenceType: "USER",
        referenceId: session.user.id
      }],
      skipDuplicates: true
    });
    if (bonus.count === 1) {
      return tx.creditWallet.update({
        where: { id: current.id },
        data: { availableCredits: { increment: 10 } },
        select: { id: true, availableCredits: true, reservedCredits: true }
      });
    }
    return current;
  });

  const transactions = await prisma.creditTransaction.findMany({
    where: { walletId: wallet.id },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: {
      id: true, type: true, availableDelta: true, reservedDelta: true,
      description: true, createdAt: true
    }
  });

  return NextResponse.json({
    wallet: {
      availableCredits: wallet.availableCredits,
      reservedCredits: wallet.reservedCredits
    },
    transactions
  });
}
