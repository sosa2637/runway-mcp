import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { put } from "@vercel/blob";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { captureGenerationCredits, releaseGenerationCredits } from "@/lib/billing/credits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function findVideoUri(value: unknown): string | null {
  if (!value || typeof value !== "object") return null;
  if (Array.isArray(value)) {
    for (const item of value) { const found = findVideoUri(item); if (found) return found; }
    return null;
  }
  const obj = value as Record<string, unknown>;
  if (typeof obj.uri === "string" && (obj.mime_type === "video/mp4" || obj.mimeType === "video/mp4" || /\.mp4(?:$|\?)/i.test(obj.uri))) return obj.uri;
  for (const child of Object.values(obj)) { const found = findVideoUri(child); if (found) return found; }
  return null;
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  const { id } = await context.params;
  const job = await prisma.generationJob.findFirst({ where: { id, userId: session.user.id, providerKey: "google-omni" } });
  if (!job) return NextResponse.json({ error: "Génération introuvable." }, { status: 404 });
  if (job.status !== "PROCESSING" || !job.providerTaskId) {
    return NextResponse.json({ generation: { id: job.id, status: job.status, outputUrl: job.status === "SUCCEEDED" ? "/api/media/" + encodeURIComponent(job.outputUrl || "") : null } });
  }
  const key = process.env.GOOGLE_AI_API_KEY;
  if (!key) return NextResponse.json({ error: "GOOGLE_AI_API_KEY manquante." }, { status: 503 });
  try {
    const response = await fetch("https://generativelanguage.googleapis.com/v1/interactions/" + encodeURIComponent(job.providerTaskId), {
      headers: { "x-goog-api-key": key }, cache: "no-store", signal: AbortSignal.timeout(30000)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data?.error?.message || "Impossible de consulter l'interaction Google.");
    const status = String(data.status || "").toLowerCase();
    if (["completed", "succeeded", "success"].includes(status)) {
      await captureGenerationCredits(job.id);
      const videoUri = findVideoUri(data.output) || findVideoUri(data.steps);
      if (!videoUri) throw new Error("Google a terminé sans exposer d'URI vidéo MP4 dans la réponse.");
      const videoResponse = await fetch(videoUri, { headers: { "x-goog-api-key": key }, cache: "no-store", signal: AbortSignal.timeout(90000) });
      if (!videoResponse.ok || !videoResponse.body) throw new Error("Téléchargement de la vidéo Google impossible.");
      const blob = await put(`users/${session.user.id}/generations/${job.id}.mp4`, videoResponse.body, {
        access: "private", contentType: "video/mp4", addRandomSuffix: false
      });
      const updated = await prisma.generationJob.update({ where: { id: job.id }, data: {
        status: "SUCCEEDED", outputUrl: blob.pathname, completedAt: new Date()
      }});
      return NextResponse.json({ generation: { id: updated.id, status: updated.status, outputUrl: "/api/media/" + encodeURIComponent(blob.pathname) } });
    }
    if (["failed", "cancelled", "canceled"].includes(status)) {
      await releaseGenerationCredits(job.id, "La génération fournisseur a échoué ou a été annulée.");
      const reason = data.errors?.[0]?.message || data.error?.message || "La génération Google a échoué.";
      const updated = await prisma.generationJob.update({ where: { id: job.id }, data: {
        status: status.startsWith("cancel") ? "CANCELLED" : "FAILED",
        errorCode: "GOOGLE_OMNI_" + status.toUpperCase(), errorMessage: reason, completedAt: new Date()
      }});
      return NextResponse.json({ generation: { id: updated.id, status: updated.status }, warning: updated.errorMessage });
    }
    return NextResponse.json({ generation: { id: job.id, status: "PROCESSING" } });
  } catch (error) {
    return NextResponse.json({ generation: { id: job.id, status: job.status }, warning: error instanceof Error ? error.message : "Erreur de suivi Google." }, { status: 502 });
  }
}
