import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createPricedGeneration, GenerationPricingError } from "@/lib/billing/generation";
import { releaseGenerationCredits } from "@/lib/billing/credits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const endpoint = process.env.BYTEPLUS_ARK_BASE_URL || "https://ark.ap-southeast.bytepluses.com/api/v3";
const model = process.env.BYTEPLUS_SEEDANCE_MODEL || "dreamina-seedance-2-6-261215";

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  if (process.env.REAL_VIDEO_GENERATION_ENABLED !== "true") {
    return NextResponse.json({ error: "La génération réelle est suspendue jusqu’à la validation du système de réservation et de règlement des crédits.", code: "BILLING_SAFETY_LOCK" }, { status: 503 });
  }
  const key = process.env.BYTEPLUS_API_KEY;
  if (!key) return NextResponse.json({ error: "Dreamina/Seedance n'est pas configuré. Ajoutez BYTEPLUS_API_KEY dans Vercel." }, { status: 503 });

  let body: { prompt?: unknown; ratio?: unknown; duration?: unknown; confirmCredits?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Requête invalide." }, { status: 400 }); }
  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  const duration = Number(body.duration ?? 5);
  if (!prompt || prompt.length > 2000 || ![5, 10, 15, 20].includes(duration)) {
    return NextResponse.json({ error: "Prompt invalide ou durée non prise en charge (5, 10, 15 ou 20 secondes)." }, { status: 400 });
  }
  if (body.confirmCredits !== true) {
    return NextResponse.json({ error: "Confirmez explicitement que BytePlus peut facturer cette génération." }, { status: 400 });
  }

  let job: { id: string };
  try {
    ({ job } = await createPricedGeneration({
      userId: session.user.id,
      prompt,
      providerKey: "dreamina",
      modelKey: model,
      aspectRatio: body.ratio === "9:16" ? "9:16" : body.ratio === "1:1" ? "1:1" : "16:9",
      durationSeconds: duration,
      resolution: "720P"
    }));
  } catch (error) {
    if (error instanceof GenerationPricingError) {
      const status = error.code === "INSUFFICIENT_CREDITS" ? 402 : 503;
      return NextResponse.json({ error: error.message, code: error.code }, { status });
    }
    throw error;
  }
  try {
    const response = await fetch(endpoint + "/contents/generations/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
      body: JSON.stringify({
        model,
        content: [{ type: "text", text: prompt }],
        generate_audio: false,
        ratio: body.ratio === "9:16" ? "9:16" : body.ratio === "1:1" ? "1:1" : "16:9",
        duration,
        watermark: true
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(45000)
    });
    const data = await response.json();
    if (!response.ok || typeof data.id !== "string") {
      throw new Error(data?.error?.message || data?.message || "BytePlus n'a pas accepté la tâche.");
    }
    const updated = await prisma.generationJob.update({
      where: { id: job.id },
      data: { providerTaskId: data.id, status: "PROCESSING" }
    });
    return NextResponse.json({ generation: { id: updated.id, status: updated.status, provider: "dreamina", model } }, { status: 202 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erreur BytePlus inconnue.";
    await releaseGenerationCredits(job.id, "Échec de la demande fournisseur.");
    await prisma.generationJob.update({ where: { id: job.id }, data: {
      status: "FAILED", errorCode: "BYTEPLUS_ERROR", errorMessage: message, completedAt: new Date()
    }});
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
