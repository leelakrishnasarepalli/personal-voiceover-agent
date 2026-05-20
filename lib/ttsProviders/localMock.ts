import { saveScriptFile } from "@/lib/storage";
import { TTSProvider } from "./types";

export function createLocalMockProvider(projectId: string): TTSProvider {
  return {
    async generateSpeech(input) {
      await saveScriptFile(projectId, input.text);

      return {
        audioFilePath: "",
        provider: "localMock",
        finalAudio: false,
        message: "Audio generation requires a TTS provider API key."
      };
    }
  };
}
