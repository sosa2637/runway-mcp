import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json({ status: "unauthorized", message: "Connectez-vous pour lancer le diagnostic." }, { status: 401 });
  }

  const endpoint = process.env.RUNWAY_MCP_URL;
  const token = process.env.RUNWAY_MCP_AUTH_TOKEN;
  if (!endpoint || !token) {
    return NextResponse.json({ status: "not_configured", message: "Configuration MCP manquante." }, { status: 503 });
  }

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ jsonrpc: "2.0", id: "safe-auth-check", method: "tools/list", params: {} }),
      cache: "no-store",
      signal: AbortSignal.timeout(15000)
    });

    const payload = await response.json().catch(() => null);
    if (response.status === 401 || response.status === 403) {
      return NextResponse.json({ status: "auth_failed", httpStatus: response.status, message: "Le serveur MCP a refusé le jeton transmis." }, { status: 502 });
    }
    if (!response.ok || payload?.error) {
      return NextResponse.json({ status: "mcp_error", httpStatus: response.status, message: payload?.error?.message || "Réponse MCP invalide." }, { status: 502 });
    }

    const tools = Array.isArray(payload?.result?.tools) ? payload.result.tools : [];
    return NextResponse.json({
      status: "connected",
      server: "runway-mcp",
      toolCount: tools.length,
      tools: tools.map((tool: { name?: string }) => tool.name).filter(Boolean)
    });
  } catch {
    return NextResponse.json({ status: "unreachable", message: "Impossible de joindre le serveur MCP." }, { status: 502 });
  }
}
