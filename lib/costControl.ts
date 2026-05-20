import { createHash } from "crypto";

export const LONG_SCRIPT_WARNING_CHARACTERS = 5000;
export const CONFIRMATION_WARNING_CHARACTERS = 3000;

export function getCharacterCount(script: string) {
  return script.length;
}

export function estimateElevenLabsCredits(script: string) {
  return getCharacterCount(script);
}

export function createScriptHash(input: {
  optimizedScript: string;
  voiceProvider: string;
  voiceId: string;
  personality: string;
}) {
  return createHash("sha256")
    .update(JSON.stringify({
      optimizedScript: input.optimizedScript.trim(),
      voiceProvider: input.voiceProvider,
      voiceId: input.voiceId,
      personality: input.personality
    }))
    .digest("hex");
}
