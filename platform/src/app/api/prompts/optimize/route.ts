import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";

export const runtime = "nodejs";

const allowedRatios = new Set(["16:9", "9:16", "1:1"]);
const allowedStyles = new Set([
  "cinematic", "realistic", "anime", "documentary", "commercial", "3d"
]);

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return NextResponse.json({ error: "Vous devez être connecté pour utiliser le générateur." }, { status: 401 });
  }

  const apiKey = process.env.GOOGLE_AI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({
      error: "Le générateur IA n’est pas encore configuré. Ajoutez GOOGLE_AI_API_KEY dans les variables d’environnement Vercel."
    }, { status: 503 });
  }

  let body: { idea?: unknown; style?: unknown; ratio?: unknown; duration?: unknown; language?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  const idea = typeof body.idea === "string" ? body.idea.trim() : "";
  const style = typeof body.style === "string" && allowedStyles.has(body.style) ? body.style : "cinematic";
  const ratio = typeof body.ratio === "string" && allowedRatios.has(body.ratio) ? body.ratio : "16:9";
  const duration = Number(body.duration);
  const language = body.language === "en" ? "English" : "French";

  if (idea.length < 10 || idea.length > 4000) {
    return NextResponse.json({ error: "Décrivez votre idée en 10 à 4 000 caractères." }, { status: 400 });
  }
  if (![5, 10].includes(duration)) {
    return NextResponse.json({ error: "Durée non prise en charge." }, { status: 400 });
  }

  const instructions = `You are an expert prompt engineer for text-to-video generation.
Transform the user's concept into one production-ready video prompt.
Preserve the user's intent. Do not invent named real people, brands, or factual claims.
Make the result visually specific and coherent. Include: subject and action, setting, sequence of visual beats, camera framing and movement, lighting, atmosphere, visual style, and continuity details.
Avoid contradictory directions, excessive adjectives, dialogue unless requested, and explanations about your process.
Return only the final prompt in ${language}.
Requested style: ${style}. Aspect ratio: ${ratio}. Target duration: ${duration} seconds.
User concept:
${idea}`;

  try {
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey
      },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: instructions }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 1200 }
      }),
      signal: AbortSignal.timeout(30000)
    });

    const data = await response.json();
    if (!response.ok) {
      console.error("Prompt generation provider error:", response.status, data?.error?.message);
      return NextResponse.json({ error: "Le service de génération de prompt est temporairement indisponible." }, { status: 502 });
    }

    const prompt = data?.candidates?.[0]?.content?.parts
      ?.map((part: { text?: string }) => part.text ?? "")
      .join("\n")
      .trim();

    if (!prompt) {
      return NextResponse.json({ error: "Le modèle n’a pas retourné de prompt. Réessayez." }, { status: 502 });
    }

    return NextResponse.json({ prompt });
  } catch (error) {
    console.error("Prompt generation request failed:", error);
    return NextResponse.json({ error: "Impossible de joindre le service IA. Réessayez dans quelques instants." }, { status: 502 });
  }
}
