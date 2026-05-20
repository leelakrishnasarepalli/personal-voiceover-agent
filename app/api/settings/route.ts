import { NextRequest, NextResponse } from "next/server";
import { getSetting, listVoiceProfiles, setSetting } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  const maxScriptWarningThreshold = Number(await getSetting("max_script_warning_threshold"));
  return NextResponse.json({
    defaultTtsProvider: (await getSetting("default_tts_provider")) || process.env.DEFAULT_TTS_PROVIDER || "elevenlabs",
    requireConfirmationOver3000: (await getSetting("require_confirmation_over_3000")) !== "false",
    defaultVoicePersonality: (await getSetting("default_voice_personality")) || "professional-consultant",
    defaultOutputFolder: (await getSetting("default_output_folder")) || "storage/audio",
    maxScriptWarningThreshold: Number.isFinite(maxScriptWarningThreshold) && maxScriptWarningThreshold > 0
      ? maxScriptWarningThreshold
      : 5000,
    elevenLabsApiKeyConfigured: Boolean(process.env.ELEVENLABS_API_KEY),
    openAiApiKeyConfigured: Boolean(process.env.OPENAI_API_KEY),
    voiceProfiles: await listVoiceProfiles()
  });
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  if (body.defaultTtsProvider) {
    await setSetting("default_tts_provider", String(body.defaultTtsProvider));
  }
  if (typeof body.requireConfirmationOver3000 === "boolean") {
    await setSetting("require_confirmation_over_3000", body.requireConfirmationOver3000 ? "true" : "false");
  }
  if (body.defaultVoicePersonality) {
    await setSetting("default_voice_personality", String(body.defaultVoicePersonality));
  }
  if (body.defaultOutputFolder) {
    await setSetting("default_output_folder", String(body.defaultOutputFolder));
  }
  if (body.maxScriptWarningThreshold) {
    await setSetting("max_script_warning_threshold", String(body.maxScriptWarningThreshold));
  }
  return GET();
}
