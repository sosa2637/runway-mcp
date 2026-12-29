import { prisma } from "@/lib/prisma";
import { reserveGenerationCredits } from "@/lib/billing/credits";

type PricedGenerationInput = {
  userId: string;
  prompt: string;
  providerKey: string;
  modelKey: string;
  aspectRatio: string;
  durationSeconds: number;
  resolution: string;
};

export class GenerationPricingError extends Error {
  constructor(message: string, public readonly code: "PRICING_NOT_CONFIGURED" | "INSUFFICIENT_CREDITS" | "PROVIDER_UNAVAILABLE") {
    super(message);
    this.name = "GenerationPricingError";
  }
}

/**
 * Resolve an active administrator-approved price and reserve the user's credits
 * atomically before any paid provider request is sent.
 */
export async function createPricedGeneration(input: PricedGenerationInput) {
  const now = new Date();
  const rule = await prisma.pricingRule.findFirst({
    where: {
      providerModel: {
        modelKey: input.modelKey,
        enabled: true,
        provider: { key: input.providerKey, enabled: true }
      },
      durationSeconds: input.durationSeconds,
      resolution: input.resolution.toUpperCase(),
      active: true,
      effectiveFrom: { lte: now },
      OR: [{ effectiveUntil: null }, { effectiveUntil: { gt: now } }]
    },
    orderBy: { effectiveFrom: "desc" },
    select: { creditPrice: true, estimatedCost: true, currency: true }
  });

  if (!rule) {
    throw new GenerationPricingError(
      "Aucun tarif actif et validé ne correspond à ce modèle, cette durée et cette résolution.",
      "PRICING_NOT_CONFIGURED"
    );
  }

  try {
    const job = await reserveGenerationCredits({
      userId: input.userId,
      prompt: input.prompt,
      providerKey: input.providerKey,
      requestedModel: input.modelKey,
      aspectRatio: input.aspectRatio,
      durationSeconds: input.durationSeconds,
      credits: rule.creditPrice,
      estimatedCostUsd: rule.currency === "USD" ? rule.estimatedCost.toString() : undefined
    });
    return { job, creditsReserved: rule.creditPrice };
  } catch (error) {
    if (error instanceof Error && error.message === "CRÉDITS_INSUFFISANTS") {
      throw new GenerationPricingError("Crédits insuffisants. La génération n'a pas été envoyée au fournisseur.", "INSUFFICIENT_CREDITS");
    }
    throw error;
  }
}
