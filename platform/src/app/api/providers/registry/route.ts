import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return NextResponse.json({ error: "Connexion requise." }, { status: 401 });
  const providers = [
    { id: "magic-hour", name: "Magic Hour", category: "video", configured: Boolean(process.env.MAGIC_HOUR_API_KEY), integration: "api", enabled: process.env.REAL_VIDEO_GENERATION_ENABLED === "true" },
    { id: "runway", name: "Runway", category: "video", configured: Boolean(process.env.RUNWAY_MCP_URL && process.env.RUNWAY_MCP_AUTH_TOKEN), integration: "mcp", enabled: process.env.REAL_VIDEO_GENERATION_ENABLED === "true" && process.env.RUNWAY_GENERATION_ENABLED === "true" },
    { id: "dreamina", name: "Dreamina / Seedance", category: "video", configured: Boolean(process.env.BYTEPLUS_API_KEY), integration: "api", enabled: process.env.REAL_VIDEO_GENERATION_ENABLED === "true" },
    { id: "google-omni", name: "Google Omni 1.2 Flash", category: "video", configured: Boolean(process.env.GOOGLE_AI_API_KEY), integration: "interactions-api", enabled: process.env.REAL_VIDEO_GENERATION_ENABLED === "true" && Boolean(process.env.GOOGLE_AI_API_KEY) },
    { id: "viggle", name: "Viggle H3", category: "video", configured: Boolean(process.env.VIGGLE_API_KEY), integration: "api", enabled: process.env.REAL_VIDEO_GENERATION_ENABLED === "true" },
    { id: "genspark", name: "Genspark", category: "router", configured: Boolean(process.env.GENSPARK_API_KEY), integration: "pending-api-validation", enabled: false },
    { id: "openai", name: "OpenAI", category: "assistant-image", configured: Boolean(process.env.OPENAI_API_KEY), integration: "pending", enabled: false },
    { id: "elevenlabs", name: "ElevenLabs", category: "audio", configured: Boolean(process.env.ELEVENLABS_API_KEY), integration: "pending", enabled: false },
  ];
  return NextResponse.json({ providers });
}
