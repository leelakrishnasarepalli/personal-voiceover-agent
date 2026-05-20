import { NextResponse } from "next/server";
import { countGeneratedProjectsThisMonth } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({
    monthlyGenerationCount: await countGeneratedProjectsThisMonth()
  });
}
