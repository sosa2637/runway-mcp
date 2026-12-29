import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { Client } from "magic-hour";
import { put } from "@vercel/blob";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { captureGenerationCredits, releaseGenerationCredits } from "@/lib/billing/credits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function firstDownload(value: unknown): string | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const first = value[0];
  if (typeof first === "string") return first;
  if (first && typeof first === "object" && "url" in first && typeof first.url === "string") return first.url;
  return null;
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  const { id } = await context.params;
  const job = await prisma.generationJob.findFirst({
    where: { id, userId: session.user.id, providerKey: "magic-hour" }
  });
  if (!job) return NextResponse.json({ error: "Génération introuvable." }, { status: 404 });
  if (job.status !== "PROCESSING" || !job.providerTaskId) {
    return NextResponse.json({ generation: { id: job.id, status: job.status, outputUrl: job.outputUrl } });
  }

  const token = process.env.MAGIC_HOUR_API_KEY;
  if (!token) return NextResponse.json({ error: "Magic Hour n'est pas configuré." }, { status: 503 });
  try {
    const client = new Client({ token });
    const result = await client.v1.videoProjects.checkResult({ id: job.providerTaskId });
    const status = String(result.status || "").toLowerCase();
    if (status === "complete") {
      await captureGenerationCredits(job.id);
      let pathname = job.outputUrl;
      if (!pathname) {
        const downloadUrl = firstDownload(result.downloads);
        if (!downloadUrl) throw new Error("Magic Hour a terminé le rendu sans fournir de lien vidéo.");
        const remote = await fetch(downloadUrl, { cache: "no-store", signal: AbortSignal.timeout(90000) });
        if (!remote.ok) throw new Error("Impossible de récupérer le fichier vidéo auprès de Magic Hour.");
        const blob = await put(`users/${session.user.id}/generations/${job.id}.mp4`, remote.body!, {
          access: "private", contentType: "video/mp4", addRandomSuffix: false
        });
        pathname = blob.pathname;
      }
      const updated = await prisma.generationJob.update({
        where: { id: job.id },
        data: { status: "SUCCEEDED", outputUrl: pathname, completedAt: new Date() }
      });
      return NextResponse.json({ generation: { id: updated.id, status: updated.status, outputUrl: "/api/media/" + encodeURIComponent(pathname!) } });
    }
    if (status === "error" || status === "failed" || status === "canceled" || status === "cancelled") {
      await releaseGenerationCredits(job.id, "La génération fournisseur a échoué ou a été annulée.");
      const updated = await prisma.generationJob.update({
        where: { id: job.id },
        data: { status: status.startsWith("cancel") ? "CANCELLED" : "FAILED", errorCode: "MAGIC_HOUR_FAILED", errorMessage: "La génération Magic Hour a échoué.", completedAt: new Date() }
      });
      return NextResponse.json({ generation: { id: updated.id, status: updated.status }, warning: updated.errorMessage });
    }
    return NextResponse.json({ generation: { id: job.id, status: "PROCESSING" } });
  } catch (error) {
    return NextResponse.json({
      generation: { id: job.id, status: job.status },
      warning: error instanceof Error ? error.message : "Actualisation Magic Hour impossible."
    }, { status: 502 });
  }
}
