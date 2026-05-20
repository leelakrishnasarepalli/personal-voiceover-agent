import { saveScriptFile } from "@/lib/storage";
import { TTSProvider } from "./types";

export function createBrowserSpeechMockProvider(projectId: string): TTSProvider {
  return {
    async generateSpeech(input) {
      await saveScriptFile(projectId, input.text);

      return {
        audioFilePath: "",
        provider: "browserSpeechMock",
        finalAudio: false,
        message: "Browser speech synthesis is available only as a future preview option, not final export audio."
      };
    }
  };
}
