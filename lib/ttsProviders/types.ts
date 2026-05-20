export type TTSGenerateInput = {
  text: string;
  voiceId?: string;
  personality?: string;
};

export type TTSGenerateResult = {
  audioFilePath: string;
  provider: string;
  finalAudio: boolean;
  message?: string;
};

export interface TTSProvider {
  generateSpeech(input: TTSGenerateInput): Promise<TTSGenerateResult>;
}
