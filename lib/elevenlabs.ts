import { getVoiceProfile } from "./db";
import { createTTSProvider } from "./ttsProviders";
import { findDefaultVoiceProfile } from "./voiceProfiles";

export async function generateVoiceoverAudio(options: {
  projectId: string;
  script: string;
  voiceProfileId?: string;
  personality?: string;
  voiceId?: string;
  preferredProvider?: string;
}) {
  const voice = options.voiceProfileId
    ? (await getVoiceProfile(options.voiceProfileId)) || findDefaultVoiceProfile(options.voiceProfileId)
    : findDefaultVoiceProfile();

  const provider = createTTSProvider({
    projectId: options.projectId,
    preferredProvider: options.preferredProvider || voice.provider,
    voiceProfile: voice
  });
  const voiceId = options.voiceId || voice.voiceId;
  const result = await provider.generateSpeech({
    text: options.script,
    voiceId,
    personality: options.personality || voice.name
  });

  return {
    ...result,
    voice: { ...voice, voiceId },
    personality: options.personality || voice.name
  };
}
