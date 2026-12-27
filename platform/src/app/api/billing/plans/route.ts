import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const [plans, packs] = await Promise.all([
    prisma.plan.findMany({
      where: { isActive: true },
      orderBy: { includedCredits: "asc" },
      select: {
        key: true, name: true, description: true, includedCredits: true,
        prices: { where: { active: true }, select: { currency: true, amount: true, interval: true } }
      }
    }),
    prisma.creditPack.findMany({
      where: { active: true },
      orderBy: { credits: "asc" },
      select: { key: true, name: true, credits: true, amount: true, currency: true }
    })
  ]);
  return NextResponse.json({ plans, packs });
}
