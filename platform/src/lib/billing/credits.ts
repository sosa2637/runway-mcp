import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type GenerationInput = {
  userId: string;
  prompt: string;
  providerKey: string;
  requestedModel: string;
  aspectRatio: string;
  durationSeconds: number;
  credits: number;
  estimatedCostUsd?: string;
};

export async function reserveGenerationCredits(input: GenerationInput) {
  if (!Number.isInteger(input.credits) || input.credits <= 0) {
    throw new Error("Le coût en crédits doit être un entier positif.");
  }

  return prisma.$transaction(async (tx) => {
    const wallet = await tx.creditWallet.findUnique({ where: { userId: input.userId } });
    if (!wallet) throw new Error("Portefeuille introuvable.");
    const updated = await tx.creditWallet.updateMany({
      where: { id: wallet.id, availableCredits: { gte: input.credits } },
      data: {
        availableCredits: { decrement: input.credits },
        reservedCredits: { increment: input.credits }
      }
    });
    if (updated.count !== 1) throw new Error("CRÉDITS_INSUFFISANTS");

    const job = await tx.generationJob.create({
      data: {
        userId: input.userId,
        prompt: input.prompt,
        providerKey: input.providerKey,
        requestedModel: input.requestedModel,
        aspectRatio: input.aspectRatio,
        durationSeconds: input.durationSeconds,
        status: "QUEUED"
      }
    });
    await tx.creditReservation.create({
      data: {
        walletId: wallet.id,
        generationJobId: job.id,
        credits: input.credits,
        estimatedCostUsd: input.estimatedCostUsd
          ? new Prisma.Decimal(input.estimatedCostUsd)
          : undefined
      }
    });
    await tx.creditTransaction.create({
      data: {
        walletId: wallet.id,
        type: "RESERVE",
        availableDelta: -input.credits,
        reservedDelta: input.credits,
        description: "Réservation pour génération " + job.id,
        idempotencyKey: "generation-reserve:" + job.id,
        referenceType: "GENERATION",
        referenceId: job.id
      }
    });
    return job;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

export async function captureGenerationCredits(generationJobId: string, actualCostUsd?: string) {
  return prisma.$transaction(async (tx) => {
    const reservation = await tx.creditReservation.findUnique({
      where: { generationJobId },
      include: { wallet: true }
    });
    if (!reservation) throw new Error("Réservation introuvable.");
    if (reservation.status === "CAPTURED") return reservation;
    if (reservation.status !== "RESERVED") throw new Error("Réservation déjà libérée.");

    const changed = await tx.creditReservation.updateMany({
      where: { id: reservation.id, status: "RESERVED" },
      data: {
        status: "CAPTURED",
        settledAt: new Date(),
        actualCostUsd: actualCostUsd ? new Prisma.Decimal(actualCostUsd) : undefined
      }
    });
    if (changed.count !== 1) throw new Error("La réservation a déjà été traitée.");

    await tx.creditWallet.update({
      where: { id: reservation.walletId },
      data: { reservedCredits: { decrement: reservation.credits } }
    });
    await tx.creditTransaction.create({
      data: {
        walletId: reservation.walletId,
        type: "CAPTURE",
        availableDelta: 0,
        reservedDelta: -reservation.credits,
        description: "Consommation génération " + generationJobId,
        idempotencyKey: "generation-capture:" + generationJobId,
        referenceType: "GENERATION",
        referenceId: generationJobId
      }
    });
    return tx.creditReservation.findUniqueOrThrow({ where: { id: reservation.id } });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

export async function releaseGenerationCredits(generationJobId: string, reason: string) {
  return prisma.$transaction(async (tx) => {
    const reservation = await tx.creditReservation.findUnique({
      where: { generationJobId }
    });
    if (!reservation) throw new Error("Réservation introuvable.");
    if (reservation.status === "RELEASED") return reservation;
    if (reservation.status !== "RESERVED") throw new Error("Une génération capturée ne peut pas être libérée.");

    const changed = await tx.creditReservation.updateMany({
      where: { id: reservation.id, status: "RESERVED" },
      data: { status: "RELEASED", settledAt: new Date() }
    });
    if (changed.count !== 1) throw new Error("La réservation a déjà été traitée.");

    await tx.creditWallet.update({
      where: { id: reservation.walletId },
      data: {
        availableCredits: { increment: reservation.credits },
        reservedCredits: { decrement: reservation.credits }
      }
    });
    await tx.creditTransaction.create({
      data: {
        walletId: reservation.walletId,
        type: "RELEASE",
        availableDelta: reservation.credits,
        reservedDelta: -reservation.credits,
        description: reason,
        idempotencyKey: "generation-release:" + generationJobId,
        referenceType: "GENERATION",
        referenceId: generationJobId
      }
    });
    return tx.creditReservation.findUniqueOrThrow({ where: { id: reservation.id } });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}
