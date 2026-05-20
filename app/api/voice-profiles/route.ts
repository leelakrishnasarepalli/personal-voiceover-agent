import { NextRequest, NextResponse } from "next/server";
import {
  createVoiceProfile,
  deleteVoiceProfile,
  listVoiceProfiles,
  updateVoiceProfile
} from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json(await listVoiceProfiles());
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  return NextResponse.json(await createVoiceProfile(body));
}

export async function PUT(request: NextRequest) {
  const body = await request.json();
  if (!body.id) {
    return NextResponse.json({ error: "Voice profile id is required." }, { status: 400 });
  }
  const profile = await updateVoiceProfile(body.id, body);
  if (!profile) {
    return NextResponse.json({ error: "Voice profile not found." }, { status: 404 });
  }
  return NextResponse.json(profile);
}

export async function DELETE(request: NextRequest) {
  const { id } = await request.json();
  if (!id) {
    return NextResponse.json({ error: "Voice profile id is required." }, { status: 400 });
  }
  await deleteVoiceProfile(id);
  return NextResponse.json({ ok: true });
}
