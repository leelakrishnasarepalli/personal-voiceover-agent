"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, KeyRound, Terminal, TriangleAlert } from "lucide-react";
import { AppShell } from "../components/AppShell";
import { VoiceProfile } from "@/lib/types";

type SettingsResponse = {
  defaultTtsProvider: string;
  defaultVoicePersonality: string;
  defaultOutputFolder: string;
  requireConfirmationOver3000: boolean;
  maxScriptWarningThreshold: number;
  elevenLabsApiKeyConfigured: boolean;
  openAiApiKeyConfigured: boolean;
  voiceProfiles: VoiceProfile[];
};

export default function SettingsPage() {
  const [settings, setSettings] = useState<SettingsResponse | undefined>();
  const [defaultTtsProvider, setDefaultTtsProvider] = useState("elevenlabs");
  const [defaultVoicePersonality, setDefaultVoicePersonality] = useState("professional-consultant");
  const [defaultOutputFolder, setDefaultOutputFolder] = useState("storage/audio");
  const [requireConfirmationOver3000, setRequireConfirmationOver3000] = useState(true);
  const [maxScriptWarningThreshold, setMaxScriptWarningThreshold] = useState(5000);
  const [status, setStatus] = useState("Ready");

  useEffect(() => {
    fetch("/api/settings")
      .then((response) => response.json())
      .then((nextSettings: SettingsResponse) => {
        setSettings(nextSettings);
        setDefaultTtsProvider(nextSettings.defaultTtsProvider);
        setDefaultVoicePersonality(nextSettings.defaultVoicePersonality);
        setDefaultOutputFolder(nextSettings.defaultOutputFolder);
        setRequireConfirmationOver3000(nextSettings.requireConfirmationOver3000);
        setMaxScriptWarningThreshold(nextSettings.maxScriptWarningThreshold);
      })
      .catch(() => setStatus("Could not load settings."));
  }, []);

  async function saveSettings() {
    setStatus("Saving settings...");
    const response = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        defaultTtsProvider,
        defaultVoicePersonality,
        defaultOutputFolder,
        requireConfirmationOver3000,
        maxScriptWarningThreshold
      })
    });
    setSettings(await response.json());
    setStatus("Settings saved to SQLite.");
  }

  return (
    <AppShell>
      <div className="mx-auto grid max-w-5xl gap-6">
        <header>
          <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">Settings</p>
          <h2 className="mt-1 text-3xl font-bold">Personal configuration</h2>
          <p className="mt-2 max-w-2xl text-stone-600">
            API keys stay in `.env.local`. This page stores only non-secret preferences in SQLite.
          </p>
        </header>

        <section className="grid gap-3 rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <Terminal className="text-teal-700" size={20} />
            <h3 className="text-lg font-bold">API Key Setup</h3>
          </div>
          <ol className="grid gap-3 text-sm text-stone-700">
            <li className="rounded-lg bg-stone-50 p-3">
              <strong>Step 1:</strong> Create `.env.local` in the project root.
            </li>
            <li className="rounded-lg bg-stone-50 p-3">
              <strong>Step 2:</strong> Add:
              <pre className="mt-2 overflow-auto rounded-lg bg-stone-950 p-3 text-xs text-stone-50">{`ELEVENLABS_API_KEY=your_key_here
OPENAI_API_KEY=your_key_here`}</pre>
            </li>
            <li className="rounded-lg bg-stone-50 p-3">
              <strong>Step 3:</strong> Restart the local server with `npm run dev`.
            </li>
          </ol>
          <div className="grid gap-3 md:grid-cols-2">
            <KeyStatus label="ELEVENLABS_API_KEY" configured={Boolean(settings?.elevenLabsApiKeyConfigured)} />
            <KeyStatus label="OPENAI_API_KEY" configured={Boolean(settings?.openAiApiKeyConfigured)} />
          </div>
          <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <TriangleAlert size={18} className="mt-0.5 shrink-0" />
            <p>API keys are not saved to SQLite. Saving keys directly in the database should only be added if you explicitly enable that later.</p>
          </div>
        </section>

        <section className="grid gap-5 rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
          <h3 className="text-lg font-bold">Defaults</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="grid gap-2">
              <span className="text-sm font-bold">Default Voice Provider</span>
              <select
                className="min-h-11 rounded-lg border border-stone-300 bg-white px-3 outline-none focus:border-teal-700"
                value={defaultTtsProvider}
                onChange={(event) => setDefaultTtsProvider(event.target.value)}
              >
                <option value="elevenlabs">ElevenLabs</option>
                <option value="localMock">Local mock fallback</option>
                <option value="browserSpeechMock">Browser speech preview mock</option>
              </select>
            </label>

            <label className="grid gap-2">
              <span className="text-sm font-bold">Default Voice Personality</span>
              <select
                className="min-h-11 rounded-lg border border-stone-300 bg-white px-3 outline-none focus:border-teal-700"
                value={defaultVoicePersonality}
                onChange={(event) => setDefaultVoicePersonality(event.target.value)}
              >
                {settings?.voiceProfiles.map((voice) => (
                  <option key={voice.id} value={voice.id}>{voice.name}</option>
                ))}
              </select>
            </label>

            <label className="grid gap-2">
              <span className="text-sm font-bold">Default Output Folder</span>
              <input
                className="min-h-11 rounded-lg border border-stone-300 bg-white px-3 outline-none focus:border-teal-700"
                value={defaultOutputFolder}
                onChange={(event) => setDefaultOutputFolder(event.target.value)}
              />
            </label>

            <label className="grid gap-2">
              <span className="text-sm font-bold">Maximum Script Length Warning Threshold</span>
              <input
                className="min-h-11 rounded-lg border border-stone-300 bg-white px-3 outline-none focus:border-teal-700"
                min={1}
                type="number"
                value={maxScriptWarningThreshold}
                onChange={(event) => setMaxScriptWarningThreshold(Number(event.target.value))}
              />
            </label>
          </div>

          <label className="flex items-start gap-3 rounded-lg border border-stone-200 bg-stone-50 p-4">
            <input
              className="mt-1"
              type="checkbox"
              checked={requireConfirmationOver3000}
              onChange={(event) => setRequireConfirmationOver3000(event.target.checked)}
            />
            <span>
              <span className="block text-sm font-bold">Require confirmation for long scripts</span>
              <span className="block text-sm text-stone-500">Adds a manual checkpoint before calling ElevenLabs for scripts above 3,000 characters.</span>
            </span>
          </label>

          <button className="min-h-11 rounded-lg bg-teal-700 px-4 font-semibold text-white hover:bg-teal-800" onClick={saveSettings}>
            Save Settings
          </button>
          <p className="text-sm text-stone-500">{status}</p>
        </section>

        <section className="grid gap-3 rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
          <h3 className="text-lg font-bold">Voice Profiles</h3>
          {settings?.voiceProfiles.map((voice) => (
            <div className="rounded-lg border border-stone-200 p-4" key={voice.id}>
              <p className="font-semibold">{voice.name}</p>
              <p className="text-sm text-stone-500">{voice.description}</p>
              <p className="mt-1 text-sm text-stone-500">{voice.useCase}</p>
              <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-stone-400">
                {voice.provider} · {voice.voiceId}
              </p>
            </div>
          ))}
        </section>
      </div>
    </AppShell>
  );
}

function KeyStatus({ label, configured }: { label: string; configured: boolean }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-stone-200 p-3">
      <div className="flex items-center gap-2">
        <KeyRound size={18} className="text-teal-700" />
        <span className="font-semibold">{label}</span>
      </div>
      <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-bold ${configured ? "bg-emerald-100 text-emerald-800" : "bg-stone-100 text-stone-600"}`}>
        {configured && <CheckCircle2 size={14} />}
        {configured ? "Configured" : "Missing"}
      </span>
    </div>
  );
}
