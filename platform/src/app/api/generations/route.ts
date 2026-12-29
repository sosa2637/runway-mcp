import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const models = new Set(["gen4.5", "veo3.1", "veo3.1_fast"]);

async function callRunwayTool(name: string, args: Record<string, unknown>) {
  const endpoint = process.env.RUNWAY_MCP_URL;
  const token = process.env.RUNWAY_MCP_AUTH_TOKEN;
  if (!endpoint || !token) {
    throw new Error("Le moteur Runway n'est pas encore configuré sur le serveur.");
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: Date.now(),
      method: "tools/call",
      params: { name, arguments: args }
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(45000)
  });

  const payload = await response.json();
  if (!response.ok || payload.error) {
    throw new Error(payload.error?.message || "Le serveur Runway est indisponible.");
  }

  const result = payload.result;
  const text = result?.content?.find((item: { type?: string }) => item.type === "text")?.text;
  if (result?.isError || !text) {
    throw new Error(text || "Runway n'a pas retourné de résultat exploitable.");
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error(text);
  }
  return parsed;
}

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return NextResponse.json({ error: "Vous devez être connecté." }, { status: 401 });
  }

  let body: { prompt?: unknown; model?: unknown; ratio?: unknown; duration?: unknown; mode?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  const model = typeof body.model === "string" ? body.model : "gen4.5";
  const ratio = body.ratio === "9:16" ? "720:1280" : "1280:720";
  const duration = Number(body.duration);

  if (!prompt || prompt.length > 1000) {
    return NextResponse.json({ error: "Le prompt Runway doit contenir entre 1 et 1 000 caractères." }, { status: 400 });
  }
  if (!models.has(model) || ![5, 10].includes(duration)) {
    return NextResponse.json({ error: "Modèle ou durée non pris en charge." }, { status: 400 });
  }

  const simulation = body.mode === "simulation";
  const runwayEnabled = process.env.RUNWAY_GENERATION_ENABLED === "true";
  if (!simulation && process.env.REAL_VIDEO_GENERATION_ENABLED !== "true") {
    return NextResponse.json({ error: "La génération réelle reste suspendue jusqu’à validation complète de la facturation.", code: "BILLING_SAFETY_LOCK" }, { status: 503 });
  }
  if (!simulation && !runwayEnabled) {
    return NextResponse.json({
      error: "La génération vidéo réelle est temporairement suspendue. Utilisez le mode simulation en attendant la réactivation du service.",
      code: "RUNWAY_TEMPORARILY_DISABLED"
    }, { status: 503 });
  }
  const job = await prisma.generationJob.create({
    data: {
      userId: session.user.id,
      prompt,
      requestedModel: model,
      providerKey: simulation ? "simulation" : "runway",
      aspectRatio: body.ratio === "9:16" ? "9:16" : "16:9",
      durationSeconds: duration,
      status: simulation ? "SUCCEEDED" : "QUEUED",
      completedAt: simulation ? new Date() : null
    }
  });

  if (simulation) {
    return NextResponse.json({
      generation: {
        id: job.id,
        status: job.status,
        model: job.requestedModel,
        createdAt: job.createdAt,
        simulation: true,
        outputUrl: null
      },
      message: "Simulation terminée. Aucun appel fournisseur et aucun crédit consommé ; aucune vidéo réelle n'a été créée."
    }, { status: 201 });
  }

  try {
    const result = await callRunwayTool("runway_generate_video", {
      promptText: prompt,
      model,
      ratio,
      duration
    });
    const taskId = typeof result.taskId === "string" ? result.taskId : null;
    if (!taskId) throw new Error("Runway n'a pas fourni d'identifiant de tâche.");

    const updated = await prisma.generationJob.update({
      where: { id: job.id },
      data: {
        providerTaskId: taskId,
        status: "PROCESSING"
      }
    });

    return NextResponse.json({
      generation: {
        id: updated.id,
        status: updated.status,
        model: updated.requestedModel,
        createdAt: updated.createdAt
      },
      message: "La tâche vidéo a été envoyée à Runway."
    }, { status: 202 });
  } catch (error) {
    const providerMessage = error instanceof Error ? error.message : "Erreur inconnue lors de l'envoi à Runway.";
    const insufficientCredits = /insufficient credits|not enough credits|credits/i.test(providerMessage);
    const message = insufficientCredits
      ? "Crédits Runway insuffisants. Aucun rendu vidéo n'a été lancé. Passe en mode simulation ou vérifie ton solde Runway."
      : providerMessage;
    await prisma.generationJob.update({
      where: { id: job.id },
      data: {
        status: "FAILED",
        errorCode: insufficientCredits ? "INSUFFICIENT_CREDITS" : "PROVIDER_ERROR",
        errorMessage: message,
        completedAt: new Date()
      }
    });
    return NextResponse.json({
      error: message,
      code: insufficientCredits ? "INSUFFICIENT_CREDITS" : "PROVIDER_ERROR",
      generationId: job.id
    }, { status: 502 });
  }
}
