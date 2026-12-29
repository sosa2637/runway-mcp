import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { response: NextResponse.json({ error: "Connexion requise." }, { status: 401 }) };
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true }
  });
  if (user?.role !== "ADMIN") {
    return { response: NextResponse.json({ error: "Accès administrateur requis." }, { status: 403 }) };
  }
  return { userId: session.user.id };
}

export async function GET() {
  const access = await requireAdmin();
  if ("response" in access) return access.response;

  const rules = await prisma.pricingRule.findMany({
    orderBy: [{ providerModel: { provider: { displayName: "asc" } } }, { effectiveFrom: "desc" }],
    include: {
      providerModel: {
        select: {
          modelKey: true,
          displayName: true,
          provider: { select: { key: true, displayName: true, enabled: true } }
        }
      }
    }
  });
  return NextResponse.json({ rules });
}

export async function POST(request: Request) {
  const access = await requireAdmin();
  if ("response" in access) return access.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps JSON invalide." }, { status: 400 });
  }

  const providerModelId = typeof body.providerModelId === "string" ? body.providerModelId.trim() : "";
  const resolution = typeof body.resolution === "string" ? body.resolution.trim().toUpperCase() : "";
  const currency = typeof body.currency === "string" ? body.currency.trim().toUpperCase() : "USD";
  const durationSeconds = Number(body.durationSeconds);
  const creditPrice = Number(body.creditPrice);
  const estimatedCost = Number(body.estimatedCost);
  const marginPercent = Number(body.marginPercent);

  if (!providerModelId || !/^[A-Z0-9_]{2,20}$/.test(resolution) ||
      !/^[A-Z]{3}$/.test(currency) ||
      !Number.isInteger(durationSeconds) || durationSeconds < 1 || durationSeconds > 600 ||
      !Number.isInteger(creditPrice) || creditPrice < 1 ||
      !Number.isFinite(estimatedCost) || estimatedCost < 0 ||
      !Number.isFinite(marginPercent) || marginPercent < 0 || marginPercent > 1000) {
    return NextResponse.json({ error: "Paramètres de tarification invalides." }, { status: 400 });
  }

  const model = await prisma.providerModel.findUnique({
    where: { id: providerModelId },
    select: { id: true, enabled: true, provider: { select: { enabled: true } } }
  });
  if (!model) return NextResponse.json({ error: "Modèle introuvable." }, { status: 404 });
  if (!model.enabled || !model.provider.enabled) {
    return NextResponse.json({ error: "Active d'abord le fournisseur et son modèle." }, { status: 409 });
  }

  const now = new Date();
  const existingRule = await prisma.pricingRule.findFirst({
    where: {
      providerModelId,
      durationSeconds,
      resolution,
      active: true,
      effectiveFrom: { lte: now },
      OR: [{ effectiveUntil: null }, { effectiveUntil: { gt: now } }]
    },
    select: { id: true }
  });
  if (existingRule) {
    return NextResponse.json({
      error: "Un tarif actif existe déjà pour ce modèle, cette durée et cette résolution. Désactivez-le ou définissez sa fin de validité avant d'en créer un autre.",
      code: "ACTIVE_PRICING_RULE_EXISTS"
    }, { status: 409 });
  }

  const rule = await prisma.pricingRule.create({
    data: {
      providerModelId,
      durationSeconds,
      resolution,
      currency,
      estimatedCost: estimatedCost.toFixed(6),
      creditPrice,
      marginPercent: marginPercent.toFixed(2),
      active: true
    }
  });
  return NextResponse.json({ rule }, { status: 201 });
}
