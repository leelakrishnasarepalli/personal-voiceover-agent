import { getVoiceProfile } from "./db";
import { findDefaultVoiceProfile } from "./voiceProfiles";

export type Platform = "linkedin" | "youtube" | "tutorial" | "product_demo";
export type DurationPreference = "short" | "medium" | "detailed";

type OptimizeOptions = {
  originalScript: string;
  personality: string;
  platform: Platform;
  durationPreference: DurationPreference;
};

type OptimizeResult = {
  optimizedScript: string;
  deliveryNotes: string;
  estimatedDurationSeconds: number;
};

const personalityBehavior: Record<string, string> = {
  "Professional Consultant": "Clear, business-friendly, confident, and not too dramatic.",
  "AI Founder": "Energetic, visionary, sharp, and demo-friendly.",
  "Calm Educator": "Slower, patient, instructional, and easy to follow.",
  "Futuristic Narrator": "Cinematic, dramatic, with strong pauses and high impact.",
  "Technical Explainer": "Precise, structured, clear, and minimal fluff."
};

export async function optimizeScript(options: OptimizeOptions): Promise<OptimizeResult> {
  const originalScript = options.originalScript.trim();
  const profile =
    (await getVoiceProfile(options.personality)) ||
    findDefaultVoiceProfile(options.personality);
  const personalityName = profile?.name || options.personality || "Professional Consultant";
  const behavior = personalityBehavior[personalityName] || profile?.description || "Professional and clear.";

  if (!process.env.OPENAI_API_KEY) {
    const optimizedScript = localOptimize(originalScript, personalityName);
    return {
      optimizedScript,
      deliveryNotes: localDeliveryNotes(personalityName, options.platform, options.durationPreference),
      estimatedDurationSeconds: estimateDurationSeconds(optimizedScript)
    };
  }

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      input: [
        {
          role: "system",
          content: `You are an AI voice director.

Rewrite the provided script for spoken voiceover delivery.

Rules:
- Keep the original meaning.
- Do not add unsupported facts.
- Make sentences shorter and easier to speak.
- Add natural pauses using ellipses where useful.
- Improve flow for narration.
- Adjust tone based on the selected personality.
- Keep the language professional and clear.
- Avoid over-dramatic wording unless the selected personality requires it.
- Return only valid JSON with keys: optimizedScript, deliveryNotes, estimatedDurationSeconds.`
        },
        {
          role: "user",
          content: `Original script:
${originalScript}

Personality: ${personalityName}
Personality behavior: ${behavior}
Platform: ${options.platform}
Duration preference: ${options.durationPreference}`
        }
      ],
      text: {
        format: {
          type: "json_schema",
          name: "voiceover_optimization",
          strict: true,
          schema: {
            type: "object",
            additionalProperties: false,
            properties: {
              optimizedScript: { type: "string" },
              deliveryNotes: { type: "string" },
              estimatedDurationSeconds: { type: "number" }
            },
            required: ["optimizedScript", "deliveryNotes", "estimatedDurationSeconds"]
          }
        }
      }
    })
  });

  if (!response.ok) {
    const optimizedScript = localOptimize(originalScript, personalityName);
    return {
      optimizedScript,
      deliveryNotes: localDeliveryNotes(personalityName, options.platform, options.durationPreference),
      estimatedDurationSeconds: estimateDurationSeconds(optimizedScript)
    };
  }

  const json = await response.json();
  const parsed = JSON.parse(json.output_text || "{}") as Partial<OptimizeResult>;
  const optimizedScript = parsed.optimizedScript || localOptimize(originalScript, personalityName);
  return {
    optimizedScript,
    deliveryNotes:
      parsed.deliveryNotes ||
      localDeliveryNotes(personalityName, options.platform, options.durationPreference),
    estimatedDurationSeconds:
      typeof parsed.estimatedDurationSeconds === "number"
        ? parsed.estimatedDurationSeconds
        : estimateDurationSeconds(optimizedScript)
  };
}

function localOptimize(script: string, personality: string) {
  const normalized = script
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\butilize\b/gi, "use")
    .replace(/\bapproximately\b/gi, "about")
    .replace(/\bfunctionality\b/gi, "feature")
    .replace(/\bin order to\b/gi, "to")
    .trim();

  const sentences = normalized
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);

  const joiner = personality === "Futuristic Narrator" ? "\n\n...\n\n" : "\n\n";
  return sentences.join(joiner);
}

function localDeliveryNotes(
  personality: string,
  platform: Platform,
  durationPreference: DurationPreference
) {
  return `Read in the ${personality} style for ${platform}. Keep pacing ${durationPreference === "short" ? "tight" : durationPreference === "detailed" ? "deliberate" : "balanced"}, with clean pauses between ideas.`;
}

function estimateDurationSeconds(script: string) {
  const words = script.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round((words / 145) * 60));
}
