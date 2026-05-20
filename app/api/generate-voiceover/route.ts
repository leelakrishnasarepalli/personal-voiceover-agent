import { NextRequest, NextResponse } from "next/server";
import { findProjectByScriptHash, getSetting, getVoiceProfile, upsertProject } from "@/lib/db";
import { generateVoiceoverAudio } from "@/lib/elevenlabs";
import { storageUrl } from "@/lib/storage";
import { createScriptHash, getCharacterCount } from "@/lib/costControl";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const projectId = body.projectId || body.id || crypto.randomUUID();
  const script = String(body.script || "");

  if (!script.trim()) {
    return NextResponse.json({ error: "A script is required to generate audio." }, { status: 400 });
  }

  try {
    const voiceProfile = body.personality ? await getVoiceProfile(body.personality) : undefined;
    const personalityName = voiceProfile?.name || String(body.personality || "Professional Consultant");
    const preferredVoiceProvider = String(body.provider || (await getSetting("default_tts_provider")) || voiceProfile?.provider || "elevenlabs");
    const voiceProvider = voiceProfile?.provider || preferredVoiceProvider;
    const voiceId = body.voiceId || voiceProfile?.voiceId;
    const scriptHash = createScriptHash({
      optimizedScript: script,
      voiceProvider,
      voiceId,
      personality: personalityName
    });
    const cachedProject = await findProjectByScriptHash(scriptHash);

    if (cachedProject?.audioFilePath) {
      return NextResponse.json({
        projectId: cachedProject.id,
        audioUrl: storageUrl(cachedProject.audioFilePath),
        localFilePath: cachedProject.audioFilePath,
        provider: "elevenlabs",
        cached: true,
        finalAudio: true,
        characterCount: getCharacterCount(script)
      });
    }

    const result = await generateVoiceoverAudio({
      projectId,
      script,
      voiceProfileId: voiceProfile?.id || body.voiceProfileId,
      personality: personalityName,
      voiceId,
      preferredProvider: preferredVoiceProvider
    });

    await upsertProject({
      id: projectId,
      title: body.title || "Untitled voiceover",
      originalScript: body.originalScript || script,
      optimizedScript: script,
      personality: personalityName,
      platform: body.platform || "product_demo",
      voiceProvider: result.provider || voiceProvider,
      voiceId,
      audioFilePath: result.finalAudio ? result.audioFilePath : undefined,
      scriptHash: result.finalAudio ? scriptHash : undefined,
      status: result.finalAudio ? "generated" : "optimized",
      notes: body.notes || ""
    });

    return NextResponse.json({
      projectId,
      audioUrl: result.finalAudio ? storageUrl(result.audioFilePath) : undefined,
      localFilePath: result.finalAudio ? result.audioFilePath : undefined,
      provider: result.provider,
      cached: false,
      finalAudio: result.finalAudio,
      message: result.message,
      characterCount: getCharacterCount(script)
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Voiceover generation failed.", detail: error instanceof Error ? error.message : String(error) },
      { status: 502 }
    );
  }
}
