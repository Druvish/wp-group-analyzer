import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const { messages } = await req.json();

  // Temporary AI logic (replace with real ML / Gemini later)
  const summary = `This chat contains ${messages.length} messages. The group seems active.`;

  return NextResponse.json({
    summary,
    sentiment: {
      positive: Math.floor(messages.length * 0.6),
      negative: Math.floor(messages.length * 0.1),
      neutral: Math.floor(messages.length * 0.3),
    },
  });
}
