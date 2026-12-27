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
  if (!token) {
    return NextResponse.json({
      connected: false,
      configured: false,
      message: "La clé Magic Hour n'est pas encore configurée côté serveur."
    }, { status: 503 });
  }

  try {
    const client = new Client({ token });
    const account = await client.v1.account.list();
    return NextResponse.json({
      connected: true,
      configured: true,
      tier: account.tier,
      credits: account.credits,
      subscription: account.subscription?.name ?? null
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const statusCode = typeof error === "object" && error && "statusCode" in error
      ? Number(error.statusCode)
      : 0;
    return NextResponse.json({
      connected: false,
      configured: true,
      message: statusCode === 401
        ? "La clé Magic Hour est invalide ou révoquée."
        : "Impossible de vérifier le compte Magic Hour pour le moment."
    }, { status: statusCode === 401 ? 401 : 502 });
  }
}
