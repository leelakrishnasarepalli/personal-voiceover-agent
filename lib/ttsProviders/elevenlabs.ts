import { promises as fs } from "fs";
import path from "path";
import { audioDir, ensureLocalStorage } from "@/lib/storage";
import { VoiceProfile } from "@/lib/types";
import { TTSProvider } from "./types";

export function createElevenLabsProvider(options: {
  projectId: string;
  voiceProfile: VoiceProfile;
}): TTSProvider {
  return {
    async generateSpeech(input) {
      await ensureLocalStorage();

      if (!process.env.ELEVENLABS_API_KEY) {
        throw new Error("ELEVENLABS_API_KEY is missing.");
      }

      const voiceId = input.voiceId || options.voiceProfile.voiceId;
      if (!voiceId) {
        throw new Error("No ElevenLabs voiceId was provided for this voiceover.");
      }

      const response = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
        {
          method: "POST",
          headers: {
            "xi-api-key": process.env.ELEVENLABS_API_KEY,
            "Content-Type": "application/json",
            Accept: "audio/mpeg"
          },
          body: JSON.stringify({
            text: input.text,
            model_id: process.env.ELEVENLABS_MODEL_ID || "eleven_flash_v2_5",
            voice_settings: {
              stability: options.voiceProfile.defaultStability,
              similarity_boost: options.voiceProfile.defaultSimilarityBoost,
              speed: options.voiceProfile.defaultSpeed
            }
          })
        }
      );

      if (!response.ok) {
        throw new Error(await response.text());
      }

      const audioFilePath = path.join(audioDir, `${options.projectId}.mp3`);
      await fs.writeFile(audioFilePath, Buffer.from(await response.arrayBuffer()));

      return {
        audioFilePath,
        provider: "elevenlabs",
        finalAudio: true
      };
    }
  };
}
