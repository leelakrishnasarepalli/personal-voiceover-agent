import { VoiceProfile } from "@/lib/types";
import { createBrowserSpeechMockProvider } from "./browserSpeechMock";
import { createElevenLabsProvider } from "./elevenlabs";
import { createLocalMockProvider } from "./localMock";
import { TTSProvider } from "./types";

export type TTSProviderId = "elevenlabs" | "browserSpeechMock" | "localMock";

export function resolveTTSProviderId(preferredProvider?: string): TTSProviderId {
  if (preferredProvider === "browserSpeechMock") return "browserSpeechMock";
  if (preferredProvider === "localMock") return "localMock";
  if (preferredProvider === "elevenlabs" && process.env.ELEVENLABS_API_KEY) return "elevenlabs";
  return process.env.ELEVENLABS_API_KEY ? "elevenlabs" : "localMock";
}

export function createTTSProvider(options: {
  projectId: string;
  preferredProvider?: string;
  voiceProfile: VoiceProfile;
}): TTSProvider {
  const providerId = resolveTTSProviderId(options.preferredProvider);

  if (providerId === "browserSpeechMock") {
    return createBrowserSpeechMockProvider(options.projectId);
  }

  if (providerId === "elevenlabs") {
    return createElevenLabsProvider({
      projectId: options.projectId,
      voiceProfile: options.voiceProfile
    });
  }

  return createLocalMockProvider(options.projectId);
}

export type { TTSGenerateInput, TTSGenerateResult, TTSProvider } from "./types";
