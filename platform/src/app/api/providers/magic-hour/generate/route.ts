import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { randomUUID } from "node:crypto";
import { Client } from "magic-hour";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createPricedGeneration, GenerationPricingError } from "@/lib/billing/generation";
import { releaseGenerationCredits } from "@/lib/billing/credits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  if (process.env.REAL_VIDEO_GENERATION_ENABLED !== "true") {
    return NextResponse.json({ error: "La génération réelle est suspendue jusqu’à la validation du système de réservation et de règlement des crédits.", code: "BILLING_SAFETY_LOCK" }, { status: 503 });
  }

  let body: { prompt?: unknown; ratio?: unknown; confirmCredits?: unknown };
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }
  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  if (!prompt || prompt.length > 2000) {
    return NextResponse.json({ error: "Le prompt doit contenir entre 1 et 2 000 caractères." }, { status: 400 });
  }
  if (body.confirmCredits !== true) {
    return NextResponse.json({ error: "Une confirmation explicite est nécessaire avant toute dépense de crédits." }, { status: 400 });
  }

  const token = process.env.MAGIC_HOUR_API_KEY;
  if (!token) return NextResponse.json({ error: "Magic Hour n'est pas configuré." }, { status: 503 });

  const client = new Client({ token });
  let job: { id: string } | null = null;
  try {
    const [account, estimate] = await Promise.all([
      client.v1.account.list(),
      client.v1.estimate.video.list({
        tool: "text-to-video", model: "ltx-2.5", resolution: "480p",
        endSeconds: 5, audio: false
      })
    ]);
    const cost = Number(estimate.estimatedCredits);
    const balance = Number(account.credits);
    if (!Number.isFinite(cost) || !Number.isFinite(balance) || balance < cost) {
      return NextResponse.json({
        error: "Crédits Magic Hour insuffisants. Aucune génération n'a été lancée.",
        credits: balance, estimatedCredits: cost
      }, { status: 402 });
    }

    const reserved = await createPricedGeneration({
      userId: session.user.id,
      prompt,
      providerKey: "magic-hour",
      modelKey: "ltx-2.5",
      aspectRatio: body.ratio === "9:16" ? "9:16" : body.ratio === "1:1" ? "1:1" : "16:9",
      durationSeconds: 5,
      resolution: "480P"
    });
    job = { id: reserved.job.id };

    const result = await client.v1.textToVideo.create({
      name: "AI Video Platform generation",
      model: "ltx-2.5",
      resolution: "480p",
      aspectRatio: body.ratio === "9:16" ? "9:16" : body.ratio === "1:1" ? "1:1" : "16:9",
      endSeconds: 5,
      audio: false,
      style: { prompt }
    }, { additionalHeaders: { "Idempotency-Key": randomUUID() } });

    const updated = await prisma.generationJob.update({
      where: { id: job.id },
      data: { providerTaskId: result.id, status: "PROCESSING" }
    });
    return NextResponse.json({
      generation: { id: updated.id, status: updated.status, model: updated.requestedModel, provider: "magic-hour" },
      creditsCharged: result.creditsCharged ?? cost,
      remainingCreditsEstimate: balance - cost
    }, { status: 202 });
  } catch (error) {
    if (error instanceof GenerationPricingError) {
      const status = error.code === "INSUFFICIENT_CREDITS" ? 402 : 503;
      return NextResponse.json({ error: error.message, code: error.code }, { status });
    }
    const message = error instanceof Error ? error.message : "Erreur Magic Hour inconnue.";
    if (job) await releaseGenerationCredits(job.id, "Échec de la demande Magic Hour.");
    if (job) await prisma.generationJob.update({
      where: { id: job.id },
      data: { status: "FAILED", errorCode: "MAGIC_HOUR_ERROR", errorMessage: message, completedAt: new Date() }
    });
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
