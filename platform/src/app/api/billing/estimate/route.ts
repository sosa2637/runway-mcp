import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });

  let body: { providerKey?: unknown; modelKey?: unknown; durationSeconds?: unknown; resolution?: unknown };
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }
  const providerKey = typeof body.providerKey === "string" ? body.providerKey : "";
  const modelKey = typeof body.modelKey === "string" ? body.modelKey : "";
  const durationSeconds = Number(body.durationSeconds);
  const resolution = typeof body.resolution === "string" ? body.resolution.trim().toUpperCase() : "";
  if (!providerKey || !modelKey || !Number.isInteger(durationSeconds) || durationSeconds <= 0 || !resolution) {
    return NextResponse.json({ error: "Paramètres de tarification invalides." }, { status: 400 });
  }

  const now = new Date();
  const rule = await prisma.pricingRule.findFirst({
    where: {
      providerModel: { modelKey, enabled: true, provider: { key: providerKey, enabled: true } },
      durationSeconds,
      resolution,
      active: true,
      effectiveFrom: { lte: now },
      OR: [{ effectiveUntil: null }, { effectiveUntil: { gt: now } }]
    },
    orderBy: { effectiveFrom: "desc" },
    select: { creditPrice: true, estimatedCost: true, currency: true, marginPercent: true }
  });
  if (!rule) return NextResponse.json({
    error: "Aucun tarif validé pour cette combinaison. La génération est désactivée jusqu'à configuration du prix.",
    code: "PRICING_NOT_CONFIGURED"
  }, { status: 409 });

  const wallet = await prisma.creditWallet.findUnique({
    where: { userId: session.user.id },
    select: { availableCredits: true, reservedCredits: true }
  });
  return NextResponse.json({
    estimate: {
      credits: rule.creditPrice,
      estimatedProviderCost: rule.estimatedCost.toString(),
      currency: rule.currency,
      marginPercent: rule.marginPercent.toString()
    },
    wallet: wallet ?? { availableCredits: 0, reservedCredits: 0 },
    canAfford: (wallet?.availableCredits ?? 0) >= rule.creditPrice
  });
}
