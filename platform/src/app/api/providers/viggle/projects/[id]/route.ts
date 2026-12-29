import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { put } from "@vercel/blob";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { captureGenerationCredits, releaseGenerationCredits } from "@/lib/billing/credits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  const { id } = await context.params;
  const job = await prisma.generationJob.findFirst({ where: { id, userId: session.user.id, providerKey: "viggle" } });
  if (!job) return NextResponse.json({ error: "Génération introuvable." }, { status: 404 });
  if (job.status !== "PROCESSING" || !job.providerTaskId) {
    return NextResponse.json({ generation: { id: job.id, status: job.status, outputUrl: job.status === "SUCCEEDED" ? "/api/media/" + encodeURIComponent(job.outputUrl || "") : null } });
  }
  const key = process.env.VIGGLE_API_KEY;
  if (!key) return NextResponse.json({ error: "VIGGLE_API_KEY manquante." }, { status: 503 });
  try {
    const response = await fetch("https://apis.viggle.ai/v1/videos/" + encodeURIComponent(job.providerTaskId), {
      headers: { Authorization: "Bearer " + key }, cache: "no-store", signal: AbortSignal.timeout(30000)
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data?.error?.message || data?.error || "Impossible de consulter la tâche Viggle.");
    const status = String(data.status || "").toLowerCase();
    if (status === "ready" || status === "complete" || status === "completed") {
      await captureGenerationCredits(job.id);
      if (typeof data.video_url !== "string") throw new Error("Viggle a terminé la tâche sans fournir de lien vidéo.");
      const remote = await fetch(data.video_url, { cache: "no-store", signal: AbortSignal.timeout(90000) });
      if (!remote.ok || !remote.body) throw new Error("Téléchargement du MP4 Viggle impossible.");
      const blob = await put(`users/${session.user.id}/generations/${job.id}.mp4`, remote.body, {
        access: "private", contentType: "video/mp4", addRandomSuffix: false
      });
      const updated = await prisma.generationJob.update({ where: { id: job.id }, data: {
        status: "SUCCEEDED", outputUrl: blob.pathname, completedAt: new Date()
      }});
      return NextResponse.json({ generation: { id: updated.id, status: updated.status, outputUrl: "/api/media/" + encodeURIComponent(blob.pathname) } });
    }
    if (["failed", "cancelled", "canceled"].includes(status)) {
      await releaseGenerationCredits(job.id, "La génération fournisseur a échoué ou a été annulée.");
      const updated = await prisma.generationJob.update({ where: { id: job.id }, data: {
        status: status.startsWith("cancel") ? "CANCELLED" : "FAILED",
        errorCode: "VIGGLE_" + status.toUpperCase(), errorMessage: data.error?.message || data.error || "La génération Viggle a échoué.",
        completedAt: new Date()
      }});
      return NextResponse.json({ generation: { id: updated.id, status: updated.status }, warning: updated.errorMessage });
    }
    return NextResponse.json({ generation: { id: job.id, status: "PROCESSING" } });
  } catch (error) {
    return NextResponse.json({ generation: { id: job.id, status: job.status }, warning: error instanceof Error ? error.message : "Erreur de suivi Viggle." }, { status: 502 });
  }
}
