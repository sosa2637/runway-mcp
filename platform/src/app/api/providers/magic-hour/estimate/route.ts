import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { Client } from "magic-hour";
import { auth } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });

  const token = process.env.MAGIC_HOUR_API_KEY;
  if (!token) return NextResponse.json({ error: "Magic Hour n'est pas encore configuré." }, { status: 503 });

  try {
    const client = new Client({ token });
    const estimate = await client.v1.estimate.video.list({
      tool: "text-to-video",
      model: "ltx-2.5",
      resolution: "480p",
      endSeconds: 5,
      audio: false
    });
    return NextResponse.json({
      model: "ltx-2.5",
      resolution: "480p",
      durationSeconds: 5,
      audio: false,
      estimatedCredits: estimate.estimatedCredits,
      createsJob: false,
      spendsCredits: false
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Impossible d'estimer le coût Magic Hour." }, { status: 502 });
  }
}
