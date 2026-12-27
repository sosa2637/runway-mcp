import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { get } from "@vercel/blob";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ pathname: string[] }> }) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  const { pathname } = await context.params;
  const key = pathname.join("/");
  const job = await prisma.generationJob.findFirst({
    where: { userId: session.user.id, providerKey: "magic-hour", outputUrl: key, status: "SUCCEEDED" },
    select: { id: true }
  });
  if (!job) return NextResponse.json({ error: "Fichier introuvable." }, { status: 404 });

  try {
    const blob = await get(key, {
      access: "private",
      ifNoneMatch: request.headers.get("if-none-match") ?? undefined
    });
    if (!blob) return NextResponse.json({ error: "Fichier introuvable." }, { status: 404 });
    if (blob.statusCode === 304) return new NextResponse(null, { status: 304, headers: { ETag: blob.blob.etag } });
    const url = new URL(request.url);
    const download = url.searchParams.get("download") === "1";
    return new NextResponse(blob.stream, {
      headers: {
        "Content-Type": blob.blob.contentType || "video/mp4",
        "Content-Disposition": download ? `attachment; filename="generation-${job.id}.mp4"` : "inline",
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
        ETag: blob.blob.etag
      }
    });
  } catch {
    return NextResponse.json({ error: "Impossible de lire le fichier vidéo." }, { status: 502 });
  }
}
