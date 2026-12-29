import { NextResponse } from "next/server";
import { headers } from "next/headers";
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
  const key = process.env.GOOGLE_AI_API_KEY;
  if (!key) return NextResponse.json({ error: "GOOGLE_AI_API_KEY manquante." }, { status: 503 });

  let body: { prompt?: unknown; duration?: unknown; ratio?: unknown; resolution?: unknown; confirmCredits?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Requête invalide." }, { status: 400 }); }
  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  const duration = Number(body.duration ?? 8);
  const resolution = body.resolution === "360p" ? "360p" : "720p";
  const aspectRatio = body.ratio === "9:16" ? "9:16" : "16:9";
  if (!prompt || prompt.length > 2000 || ![8, 10, 12, 14, 15].includes(duration)) {
    return NextResponse.json({ error: "Prompt invalide ou durée non prise en charge." }, { status: 400 });
  }
  if (body.confirmCredits !== true) {
    return NextResponse.json({ error: "Confirme explicitement la génération Google, qui peut être facturée." }, { status: 400 });
  }

  let job: { id: string };
  try {
    ({ job } = await createPricedGeneration({
      userId: session.user.id,
      prompt,
      providerKey: "google-omni",
      modelKey: "gemini-omni-1.2-flash",
      aspectRatio,
      durationSeconds: duration,
      resolution: resolution.toUpperCase()
    }));
  } catch (error) {
    if (error instanceof GenerationPricingError) {
      const status = error.code === "INSUFFICIENT_CREDITS" ? 402 : 503;
      return NextResponse.json({ error: error.message, code: error.code }, { status });
    }
    throw error;
  }

  try {
    const response = await fetch("https://generativelanguage.googleapis.com/v1/interactions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        model: "gemini-omni-1.2-flash",
        input: prompt,
        response_format: { type: "video", duration: duration + "s", resolution },
        background: true,
        store: true
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(45000)
    });
    const data = await response.json();
    if (!response.ok || typeof data.id !== "string") {
      throw new Error(data?.error?.message || data?.message || "Google n'a pas accepté la génération.");
    }
    const updated = await prisma.generationJob.update({ where: { id: job.id }, data: {
      providerTaskId: data.id, status: "PROCESSING"
    }});
    return NextResponse.json({ generation: { id: updated.id, status: updated.status, provider: "google-omni", model: updated.requestedModel } }, { status: 202 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur Google Gemini inconnue.";
    await releaseGenerationCredits(job.id, "Échec de la demande fournisseur.");
    await prisma.generationJob.update({ where: { id: job.id }, data: {
      status: "FAILED", errorCode: "GOOGLE_OMNI_ERROR", errorMessage: message, completedAt: new Date()
    }});
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
