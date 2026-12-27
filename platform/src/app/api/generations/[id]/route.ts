import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function getRunwayTask(taskId: string) {
  const endpoint = process.env.RUNWAY_MCP_URL;
  const token = process.env.RUNWAY_MCP_AUTH_TOKEN;
  if (!endpoint || !token) throw new Error("Le moteur Runway n'est pas configuré.");

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: Date.now(),
      method: "tools/call",
      params: { name: "runway_get_task", arguments: { taskId } }
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(30000)
  });

  const payload = await response.json();
  if (!response.ok || payload.error) throw new Error(payload.error?.message || "Impossible de joindre Runway.");
  const result = payload.result;
  const text = result?.content?.find((item: { type?: string }) => item.type === "text")?.text;
  if (result?.isError || !text) throw new Error(text || "Réponse Runway invalide.");
  return JSON.parse(text) as Record<string, unknown>;
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Vous devez être connecté." }, { status: 401 });

  const { id } = await context.params;
  const job = await prisma.generationJob.findFirst({
    where: { id, userId: session.user.id }
  });
  if (!job) return NextResponse.json({ error: "Génération introuvable." }, { status: 404 });

  if (job.status === "PROCESSING" && job.providerKey === "runway" && job.providerTaskId) {
    try {
      const task = await getRunwayTask(job.providerTaskId);
      const rawStatus = String(task.status || "").toUpperCase();
      const status: "SUCCEEDED" | "FAILED" | "CANCELLED" | "PROCESSING" =
        rawStatus === "SUCCEEDED" || rawStatus === "FAILED" || rawStatus === "CANCELLED"
          ? rawStatus
          : "PROCESSING";
      const output = task.output;
      const outputUrl = typeof output === "string"
        ? output
        : Array.isArray(output) && typeof output[0] === "string"
          ? output[0]
          : output && typeof output === "object" && "url" in output && typeof output.url === "string"
            ? output.url
            : null;

      const updated = await prisma.generationJob.update({
        where: { id: job.id },
        data: {
          status,
          outputUrl: status === "SUCCEEDED" ? outputUrl : job.outputUrl,
          errorMessage: status === "FAILED" ? String(task.failure || "La génération a échoué.") : job.errorMessage,
          completedAt: ["SUCCEEDED", "FAILED", "CANCELLED"].includes(status) ? new Date() : null
        }
      });
      return NextResponse.json({ generation: updated });
    } catch (error) {
      return NextResponse.json({
        generation: job,
        warning: error instanceof Error ? error.message : "Le statut Runway n'a pas pu être actualisé."
      });
    }
  }

  return NextResponse.json({ generation: job });
}
