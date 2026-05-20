export type VoicePersonality = {
  id: string;
  name: string;
  description: string;
  tone: string;
  pace: "slow" | "steady" | "bright";
  provider: "local" | "elevenlabs";
  localVoice?: string;
  elevenLabsVoiceId?: string;
};

export type VoiceProfile = {
  id: string;
  name: string;
  provider: string;
  voiceId: string;
  description: string;
  useCase: string;
  defaultSpeed: number;
  defaultStability: number;
  defaultSimilarityBoost: number;
  createdAt: string;
};

export type VoiceoverProject = {
  id: string;
  title: string;
  originalScript: string;
  optimizedScript: string;
  personality: string;
  platform: string;
  voiceProvider: string;
  voiceId: string;
  audioFilePath?: string;
  scriptHash?: string;
  status: "draft" | "optimized" | "generated";
  notes: string;
  scriptPath?: string;
  createdAt: string;
  updatedAt: string;
};

export type AppSettings = {
  defaultTtsProvider: string;
  elevenLabsApiKeyConfigured: boolean;
  openAiApiKeyConfigured: boolean;
  requireConfirmationOver3000: boolean;
};

export type NarrationStyle = {
  id: string;
  name: string;
  description: string;
  instructions: string;
};

export type Project = {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  originalScript: string;
  improvedScript: string;
  voiceId: string;
  styleId: string;
  audioFile?: string;
  notes?: string;
};

export type Library = {
  voices: VoicePersonality[];
  styles: NarrationStyle[];
};
