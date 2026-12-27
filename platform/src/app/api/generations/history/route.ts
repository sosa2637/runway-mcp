import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  const generations = await prisma.generationJob.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    take: 30,
    select: {
      id: true, prompt: true, status: true, requestedModel: true,
      providerKey: true, aspectRatio: true, durationSeconds: true,
      outputUrl: true, errorMessage: true, createdAt: true, completedAt: true
    }
  });
  return NextResponse.json({
    generations: generations.map(item => ({
      ...item,
      outputUrl: item.providerKey === "magic-hour" && item.outputUrl
        ? "/api/media/" + encodeURIComponent(item.outputUrl)
        : item.outputUrl
    }))
  }, { headers: { "Cache-Control": "no-store" } });
}
