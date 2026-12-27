import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true }
  });
  if (user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Accès administrateur requis." }, { status: 403 });
  }

  const providers = await prisma.provider.findMany({
    orderBy: [{ priority: "asc" }, { displayName: "asc" }],
    select: {
      id: true,
      key: true,
      displayName: true,
      enabled: true,
      models: {
        orderBy: { displayName: "asc" },
        select: {
          id: true,
          modelKey: true,
          displayName: true,
          enabled: true,
          supportsTextToVideo: true,
          supportsImageToVideo: true
        }
      }
    }
  });

  return NextResponse.json({ providers });
}
