"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, FileAudio, FolderCheck, Mic2, Save, Sparkles, Wand2 } from "lucide-react";
import { AppShell } from "./components/AppShell";
import { VoiceProfile } from "@/lib/types";

type GenerateResponse = {
  projectId?: string;
  audioUrl?: string;
  localFilePath?: string;
  provider: string;
  cached?: boolean;
  finalAudio?: boolean;
  message?: string;
  characterCount?: number;
};

type OptimizeResponse = {
  optimizedScript: string;
  deliveryNotes: string;
  estimatedDurationSeconds: number;
};

const sampleScripts = [
  {
    label: "Load Voice Pluto Demo Script",
    title: "Voice Pluto Demo",
    platform: "product_demo",
    duration: "medium",
    script: `Voice Pluto is a local-first voiceover agent for product demos.

Instead of starting with a blank page, I can paste a rough demo script, choose a narration personality, and let the app rewrite the copy for spoken delivery.

The workflow is simple. First, I add the raw script. Then the AI voice director shortens sentences, adds natural pauses, and gives delivery notes. After that, I generate the MP3, preview it, and save the whole demo asset locally.

Everything is organized for repeat use: previous scripts, voice personalities, audio files, and exports stay in my local project history.

The result is a faster way to create polished voiceovers for LinkedIn videos, product walkthroughs, and portfolio demos.`
  },
  {
    label: "Load AI Project Coordinator Demo Script",
    title: "AI Project Coordinator Demo",
    platform: "product_demo",
    duration: "medium",
    script: `This demo shows an AI project coordinator that turns messy meeting notes into a clean execution plan.

The problem is familiar: after a meeting, action items are scattered across transcripts, chat messages, and memory. Owners are unclear. Deadlines are missing.

The agent reads the notes, identifies decisions, extracts tasks, assigns likely owners, and flags anything that needs human confirmation.

Then it creates a structured project summary with next steps, risks, and follow-up questions.

The value is simple: less manual coordination, fewer missed details, and a faster path from conversation to action.`
  },
  {
    label: "Load Playwright Automation Demo Script",
    title: "Playwright Automation Demo",
    platform: "tutorial",
    duration: "medium",
    script: `In this demo, I will show a Playwright automation that tests a product workflow from the user's point of view.

The script opens the app, signs into the local test account, fills the key fields, submits the form, and verifies that the expected result appears on the page.

This matters because product demos often break in small ways: a button moves, a label changes, or a response does not render correctly.

With Playwright, the workflow becomes repeatable. I can run the same check before recording a demo and catch issues before they show up on camera.

The result is a more reliable demo recording process.`
  },
  {
    label: "Load PMILOC Workflow Demo Script",
    title: "PMILOC Workflow Demo",
    platform: "product_demo",
    duration: "medium",
    script: `This demo walks through the PMILOC workflow for managing a structured learning or certification plan.

Instead of tracking progress across scattered notes, spreadsheets, and browser tabs, the workflow brings everything into one guided system.

It captures the learner's goal, maps the required modules, tracks completion status, and highlights the next best action.

The automation keeps the plan current, reduces manual follow-up, and makes progress easier to explain.

For project managers and business analysts, the value is clarity: one view of the work, the status, and the path forward.`
  }
] as const;

const workflowSections = [
  { title: "Create Voiceover", detail: "Paste a script or load a demo-ready sample." },
  { title: "Optimize Script", detail: "Rewrite rough copy for natural spoken narration." },
  { title: "Choose Personality", detail: "Match the narration style to the demo context." },
  { title: "Generate Audio", detail: "Create or reuse a local MP3 with cost controls." },
  { title: "Save Demo Asset", detail: "Store the script, notes, audio, and metadata locally." }
];

export default function VoiceoverCreationPage() {
  const [title, setTitle] = useState("Untitled voiceover");
  const [script, setScript] = useState("");
  const [optimizedScript, setOptimizedScript] = useState("");
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [estimatedDurationSeconds, setEstimatedDurationSeconds] = useState<number | undefined>();
  const [voiceProfiles, setVoiceProfiles] = useState<VoiceProfile[]>([]);
  const [personality, setPersonality] = useState("professional-consultant");
  const [platform, setPlatform] = useState("product_demo");
  const [durationPreference, setDurationPreference] = useState("medium");
  const [audio, setAudio] = useState<GenerateResponse | undefined>();
  const [status, setStatus] = useState("Ready");
  const [busy, setBusy] = useState(false);
  const [savedProjectId, setSavedProjectId] = useState<string | undefined>();
  const [monthlyGenerationCount, setMonthlyGenerationCount] = useState(0);
  const [requireConfirmationOver3000, setRequireConfirmationOver3000] = useState(true);
  const [longScriptConfirmed, setLongScriptConfirmed] = useState(false);
  const [maxScriptWarningThreshold, setMaxScriptWarningThreshold] = useState(5000);

  useEffect(() => {
    Promise.all([
      fetch("/api/voice-profiles").then((response) => response.json()),
      fetch("/api/usage").then((response) => response.json()),
      fetch("/api/settings").then((response) => response.json())
    ])
      .then(([profiles, usage, settings]: [
        VoiceProfile[],
        { monthlyGenerationCount?: number },
        {
          defaultVoicePersonality?: string;
          requireConfirmationOver3000?: boolean;
          maxScriptWarningThreshold?: number;
        }
      ]) => {
        setVoiceProfiles(profiles);
        setPersonality(settings.defaultVoicePersonality || profiles[0]?.id || "professional-consultant");
        setMonthlyGenerationCount(usage.monthlyGenerationCount || 0);
        setRequireConfirmationOver3000(settings.requireConfirmationOver3000 !== false);
        if (settings.maxScriptWarningThreshold) {
          setMaxScriptWarningThreshold(settings.maxScriptWarningThreshold);
        }
      })
      .catch(() => setStatus("Could not load voiceover settings."));
  }, []);

  const selectedProfile = useMemo(
    () => voiceProfiles.find((profile) => profile.id === personality),
    [personality, voiceProfiles]
  );
  const narrationScript = (optimizedScript || script).trim();
  const characterCount = narrationScript.length;
  const estimatedCredits = characterCount;
  const showLongScriptWarning = characterCount > maxScriptWarningThreshold;
  const needsConfirmation = requireConfirmationOver3000 && characterCount > 3000;

  function loadSample(sample: typeof sampleScripts[number]) {
    setTitle(sample.title);
    setScript(sample.script);
    setOptimizedScript("");
    setDeliveryNotes("");
    setEstimatedDurationSeconds(undefined);
    setPlatform(sample.platform);
    setDurationPreference(sample.duration);
    setAudio(undefined);
    setSavedProjectId(undefined);
    setLongScriptConfirmed(false);
    setStatus(`${sample.title} loaded.`);
  }

  async function generateVoiceover() {
    if (!narrationScript || !selectedProfile) return;
    if (needsConfirmation && !longScriptConfirmed) {
      setStatus("Confirm the 3,000+ character generation before calling ElevenLabs.");
      return;
    }
    setBusy(true);
    setStatus("Generating audio...");
    setAudio(undefined);

    const response = await fetch("/api/generate-voiceover", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        originalScript: script,
        script: narrationScript,
        notes: deliveryNotes,
        platform,
        personality: selectedProfile.id,
        voiceId: selectedProfile.voiceId
      })
    });
    const result = await response.json();
    setBusy(false);

    if (!response.ok) {
      setStatus(result.error || "Voiceover generation failed.");
      return;
    }

    if (!result.finalAudio) {
      setAudio(undefined);
      setSavedProjectId(result.projectId || savedProjectId);
      setStatus(result.message || "Audio generation requires a TTS provider API key.");
      return;
    }

    setAudio(result);
    setSavedProjectId(result.projectId || savedProjectId);
    setStatus(result.cached ? "Reused cached MP3 from local storage." : "MP3 generated and saved under storage/audio.");
    if (!result.cached) {
      setMonthlyGenerationCount((count) => count + 1);
    }
  }

  async function optimizeForVoiceover() {
    if (!script.trim() || !selectedProfile) return;
    setBusy(true);
    setStatus("Optimizing script with AI voice director...");

    const response = await fetch("/api/optimize-script", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        originalScript: script,
        personality: selectedProfile.id,
        platform,
        durationPreference
      })
    });
    const result = (await response.json()) as OptimizeResponse & { error?: string };
    setBusy(false);

    if (!response.ok) {
      setStatus(result.error || "Script optimization failed.");
      return;
    }

    setOptimizedScript(result.optimizedScript);
    setDeliveryNotes(result.deliveryNotes);
    setEstimatedDurationSeconds(result.estimatedDurationSeconds);
    setStatus("Optimized narration is ready to review.");
  }

  async function saveProject() {
    if (!selectedProfile) return;
    setBusy(true);
    setStatus("Saving project metadata to SQLite...");
    const response = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: savedProjectId,
        title,
        originalScript: script,
        optimizedScript: optimizedScript || script,
        personality: selectedProfile.name,
        platform,
        voiceProvider: selectedProfile.provider,
        voiceId: selectedProfile.voiceId,
        audioFilePath: audio?.localFilePath,
        status: audio ? "generated" : optimizedScript ? "optimized" : "draft",
        notes: deliveryNotes
      })
    });
    const project = await response.json();
    setBusy(false);

    if (!response.ok) {
      setStatus(project.error || "Could not save project.");
      return;
    }

    setSavedProjectId(project.id);
    setStatus("Project saved locally.");
  }

  return (
    <AppShell>
      <div className="mx-auto grid max-w-7xl gap-6">
        <header className="grid gap-4 rounded-lg border border-[var(--app-border)] bg-[var(--app-card)] p-5 shadow-[var(--app-shadow)] xl:grid-cols-[1fr_auto] xl:items-end">
          <div>
            <p className="studio-kicker text-sm font-semibold uppercase tracking-wide">Voiceover Agent</p>
            <h2 className="mt-2 text-4xl font-bold leading-tight">AI voice director for product demos.</h2>
            <p className="studio-muted mt-3 max-w-3xl text-lg">
              Create polished demo narration, generate audio locally, and save reusable demo assets without turning this into a SaaS dashboard.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-5 xl:w-[560px]">
            {workflowSections.map((section, index) => (
              <div className="studio-panel rounded-lg p-3" key={section.title}>
                <p className="text-xs font-bold uppercase tracking-wide text-[var(--app-accent)]">0{index + 1}</p>
                <p className="mt-1 font-bold">{section.title}</p>
                <p className="studio-muted mt-1 text-xs leading-5">{section.detail}</p>
              </div>
            ))}
          </div>
        </header>

        <section className="studio-card grid gap-3 rounded-lg p-4">
          <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
            <div>
              <p className="text-lg font-bold">Sample Demo Scripts</p>
              <p className="studio-muted text-sm">Load a realistic starter script, then optimize and record.</p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {sampleScripts.map((sample) => (
                <button
                  className="min-h-11 rounded-lg border border-[var(--app-border)] bg-[var(--app-card-soft)] px-3 text-left text-sm font-semibold hover:border-[var(--app-accent)] disabled:opacity-50"
                  disabled={busy}
                  key={sample.label}
                  onClick={() => loadSample(sample)}
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="grid gap-4">
            <section className="studio-card grid gap-4 rounded-lg p-5">
              <div className="flex items-center gap-3">
                <div className="grid h-11 w-11 place-items-center rounded-lg bg-[var(--app-accent-soft)] text-[var(--app-accent)]">
                  <Mic2 size={22} />
                </div>
                <div>
                  <p className="text-xl font-bold">Create Voiceover</p>
                  <p className="studio-muted text-sm">Start with a title and the raw script you want to narrate.</p>
                </div>
              </div>
              <label className="grid gap-2">
                <span className="text-sm font-bold">Project Title</span>
                <input
                  className="studio-field min-h-12 rounded-lg px-4 text-xl font-bold outline-none focus:border-[var(--app-accent)]"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                />
              </label>
            </section>

            <section className="grid gap-4 lg:grid-cols-2">
              <label className="studio-card grid gap-3 rounded-lg p-5">
                <span className="flex items-center gap-2 text-lg font-bold">
                  <Wand2 size={20} className="text-[var(--app-accent)]" />
                  Optimize Script
                </span>
                <textarea
                  className="studio-field min-h-[520px] resize-none rounded-lg p-4 text-base leading-7 outline-none focus:border-[var(--app-accent)]"
                  placeholder="Paste your raw demo script here..."
                  value={script}
                  onChange={(event) => {
                    setScript(event.target.value);
                    setLongScriptConfirmed(false);
                  }}
                />
              </label>

              <label className="studio-card grid gap-3 rounded-lg p-5">
                <span className="flex items-center gap-2 text-lg font-bold">
                  <Sparkles size={20} className="text-[var(--app-accent)]" />
                  Spoken Narration
                </span>
                <textarea
                  className="studio-field min-h-[520px] resize-none rounded-lg p-4 text-base leading-7 outline-none focus:border-[var(--app-accent)]"
                  placeholder="The optimized narration appears here. Edit before generating audio."
                  value={optimizedScript}
                  onChange={(event) => {
                    setOptimizedScript(event.target.value);
                    setLongScriptConfirmed(false);
                  }}
                />
              </label>
            </section>
          </div>

          <aside className="grid content-start gap-4">
            <section className="studio-card grid gap-4 rounded-lg p-5">
              <div>
                <p className="text-xl font-bold">Choose Personality</p>
                <p className="studio-muted text-sm">Pick the voice profile, platform, and narration length.</p>
              </div>

              <label className="grid gap-2">
                <span className="text-sm font-bold">Voice Personality</span>
                <select
                  className="studio-field min-h-11 rounded-lg px-3 outline-none focus:border-[var(--app-accent)]"
                  value={personality}
                  onChange={(event) => setPersonality(event.target.value)}
                >
                  {voiceProfiles.map((profile) => (
                    <option key={profile.id} value={profile.id}>
                      {profile.name}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="grid gap-2">
                  <span className="text-sm font-bold">Platform</span>
                  <select
                    className="studio-field min-h-11 rounded-lg px-3 outline-none focus:border-[var(--app-accent)]"
                    value={platform}
                    onChange={(event) => setPlatform(event.target.value)}
                  >
                    <option value="linkedin">LinkedIn</option>
                    <option value="youtube">YouTube</option>
                    <option value="tutorial">Tutorial</option>
                    <option value="product_demo">Product Demo</option>
                  </select>
                </label>

                <label className="grid gap-2">
                  <span className="text-sm font-bold">Duration</span>
                  <select
                    className="studio-field min-h-11 rounded-lg px-3 outline-none focus:border-[var(--app-accent)]"
                    value={durationPreference}
                    onChange={(event) => setDurationPreference(event.target.value)}
                  >
                    <option value="short">Short</option>
                    <option value="medium">Medium</option>
                    <option value="detailed">Detailed</option>
                  </select>
                </label>
              </div>

              {selectedProfile && (
                <div className="studio-panel rounded-lg p-4">
                  <p className="font-semibold">{selectedProfile.description}</p>
                  <p className="studio-muted mt-2 text-sm">{selectedProfile.useCase}</p>
                  <p className="studio-muted mt-3 break-all text-xs font-semibold uppercase tracking-wide">
                    {selectedProfile.provider} · {selectedProfile.voiceId}
                  </p>
                </div>
              )}
            </section>

            <section className="studio-card grid gap-4 rounded-lg p-5">
              <div>
                <p className="text-xl font-bold">Generate Audio</p>
                <p className="studio-muted text-sm">Review cost signals before creating the final MP3.</p>
              </div>

              <div className="studio-panel grid gap-2 rounded-lg p-4">
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <span className="studio-muted">Characters</span>
                  <span className="text-right font-semibold">{characterCount.toLocaleString()}</span>
                  <span className="studio-muted">ElevenLabs credits</span>
                  <span className="text-right font-semibold">{estimatedCredits.toLocaleString()}</span>
                  <span className="studio-muted">This month</span>
                  <span className="text-right font-semibold">{monthlyGenerationCount.toLocaleString()}</span>
                </div>
                {showLongScriptWarning && (
                  <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm font-semibold text-amber-900">
                    This script is over {maxScriptWarningThreshold.toLocaleString()} characters.
                  </p>
                )}
                {needsConfirmation && (
                  <label className="flex items-start gap-2 rounded-lg border border-[var(--app-border)] bg-[var(--app-card)] p-3 text-sm">
                    <input
                      className="mt-1"
                      type="checkbox"
                      checked={longScriptConfirmed}
                      onChange={(event) => setLongScriptConfirmed(event.target.checked)}
                    />
                    <span>Confirm ElevenLabs generation for a script above 3,000 characters.</span>
                  </label>
                )}
              </div>

              <div className="grid gap-2">
                <button
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[var(--app-accent-soft)] px-4 font-bold text-[var(--app-accent)] hover:brightness-95 disabled:opacity-50"
                  disabled={busy || !script.trim() || !selectedProfile}
                  onClick={optimizeForVoiceover}
                >
                  <Sparkles size={18} />
                  Optimize for Voiceover
                </button>
                <button
                  className="studio-primary inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-4 font-bold disabled:opacity-50"
                  disabled={busy || !narrationScript || !selectedProfile || (needsConfirmation && !longScriptConfirmed)}
                  onClick={generateVoiceover}
                >
                  <FileAudio size={18} />
                  Generate Audio
                </button>
              </div>
            </section>

            <section className="studio-card grid gap-4 rounded-lg p-5">
              <div className="flex items-center gap-2">
                <FolderCheck size={20} className="text-[var(--app-accent)]" />
                <p className="text-xl font-bold">Save Demo Asset</p>
              </div>
              <button
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-[var(--app-border)] bg-[var(--app-card-soft)] px-4 font-bold hover:border-[var(--app-accent)] disabled:opacity-50"
                disabled={busy || !script.trim()}
                onClick={saveProject}
              >
                <Save size={18} />
                Save Project
              </button>

              {(deliveryNotes || estimatedDurationSeconds) && (
                <div className="studio-panel rounded-lg p-4">
                  <p className="text-sm font-bold">Delivery Notes</p>
                  {deliveryNotes && <p className="studio-muted mt-2 text-sm">{deliveryNotes}</p>}
                  {estimatedDurationSeconds && (
                    <p className="studio-muted mt-3 text-xs font-semibold uppercase tracking-wide">
                      Estimated duration: {estimatedDurationSeconds}s
                    </p>
                  )}
                </div>
              )}

              <div className="studio-panel rounded-lg p-4">
                <p className="text-sm font-bold">Status</p>
                <p className="studio-muted mt-1 text-sm">{status}</p>
              </div>

              {audio?.audioUrl && (
                <div className="studio-panel grid gap-4 rounded-lg p-4">
                  <div className="flex items-center gap-2">
                    <FileAudio size={18} className="text-[var(--app-accent)]" />
                    <p className="text-sm font-bold">Audio Preview</p>
                  </div>
                  <audio className="w-full" controls src={audio.audioUrl} />
                  <a
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-stone-950 px-4 font-semibold text-white hover:bg-stone-800"
                    download
                    href={audio.audioUrl}
                  >
                    <Download size={18} />
                    Download MP3
                  </a>
                  <p className="studio-muted break-all text-xs">{audio.localFilePath}</p>
                  {audio.cached && (
                    <p className="rounded-lg bg-emerald-100 p-2 text-xs font-semibold text-emerald-800">
                      Cache hit: ElevenLabs was not called for this generation.
                    </p>
                  )}
                </div>
              )}
            </section>
          </aside>
        </section>
      </div>
    </AppShell>
  );
}
