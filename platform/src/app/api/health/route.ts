import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      status: "ok",
      service: "ai-video-platform",
      database: "connected",
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error("Health check database connection failed:", error);
    return NextResponse.json({
      status: "degraded",
      service: "ai-video-platform",
      database: "disconnected",
      timestamp: new Date().toISOString()
    }, { status: 503 });
  }
}
