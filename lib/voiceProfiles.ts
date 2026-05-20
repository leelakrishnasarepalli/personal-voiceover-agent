import { VoiceProfile } from "./types";

const defaultVoiceId = process.env.DEFAULT_ELEVENLABS_VOICE_ID || "JBFqnCBsd6RMkjVDRZzb";
const now = new Date().toISOString();

export const defaultVoiceProfiles: VoiceProfile[] = [
  {
    id: "professional-consultant",
    name: "Professional Consultant",
    provider: "elevenlabs",
    voiceId: defaultVoiceId,
    description: "Clear, calm, trustworthy, and structured.",
    useCase: "LinkedIn demos, PM/BA explanation videos",
    defaultSpeed: 1,
    defaultStability: 0.58,
    defaultSimilarityBoost: 0.78,
    createdAt: now
  },
  {
    id: "ai-founder",
    name: "AI Founder",
    provider: "elevenlabs",
    voiceId: defaultVoiceId,
    description: "Confident, energetic, and visionary.",
    useCase: "Product demo, startup-style narration",
    defaultSpeed: 1.05,
    defaultStability: 0.5,
    defaultSimilarityBoost: 0.76,
    createdAt: now
  },
  {
    id: "calm-educator",
    name: "Calm Educator",
    provider: "elevenlabs",
    voiceId: defaultVoiceId,
    description: "Slow, clear, and instructional.",
    useCase: "Tutorial walkthroughs",
    defaultSpeed: 0.92,
    defaultStability: 0.68,
    defaultSimilarityBoost: 0.8,
    createdAt: now
  },
  {
    id: "futuristic-narrator",
    name: "Futuristic Narrator",
    provider: "elevenlabs",
    voiceId: defaultVoiceId,
    description: "Cinematic, dramatic, and modern.",
    useCase: "AI automation demos",
    defaultSpeed: 0.98,
    defaultStability: 0.45,
    defaultSimilarityBoost: 0.74,
    createdAt: now
  },
  {
    id: "technical-explainer",
    name: "Technical Explainer",
    provider: "elevenlabs",
    voiceId: defaultVoiceId,
    description: "Precise, direct, and slightly slower.",
    useCase: "Architecture, API, workflow demos",
    defaultSpeed: 0.94,
    defaultStability: 0.62,
    defaultSimilarityBoost: 0.79,
    createdAt: now
  }
];

export function findDefaultVoiceProfile(id?: string) {
  return defaultVoiceProfiles.find((voice) => voice.id === id) || defaultVoiceProfiles[0];
}
