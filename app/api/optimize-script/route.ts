import { NextRequest, NextResponse } from "next/server";
import { optimizeScript } from "@/lib/scriptOptimizer";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const originalScript = String(body.originalScript || "");

  if (!originalScript.trim()) {
    return NextResponse.json({ error: "A script is required." }, { status: 400 });
  }

  const result = await optimizeScript({
    originalScript,
    personality: String(body.personality || "professional-consultant"),
    platform: body.platform || "product_demo",
    durationPreference: body.durationPreference || "medium"
  });

  return NextResponse.json(result);
}
