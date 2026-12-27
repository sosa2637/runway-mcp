import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "ai-video-platform",
    timestamp: new Date().toISOString()
  });
}
