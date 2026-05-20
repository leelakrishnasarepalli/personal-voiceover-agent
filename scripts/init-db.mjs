import { mkdir } from "node:fs/promises";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const root = process.cwd();
const dataDir = path.join(root, "data");
const storageDir = path.join(root, "storage");
const defaultVoiceId = process.env.DEFAULT_ELEVENLABS_VOICE_ID || "JBFqnCBsd6RMkjVDRZzb";
const now = new Date().toISOString();

const defaultVoiceProfiles = [
  {
    id: "professional-consultant",
    name: "Professional Consultant",
    provider: "elevenlabs",
    voice_id: defaultVoiceId,
    description: "Clear, calm, trustworthy, and structured.",
    use_case: "LinkedIn demos, PM/BA explanation videos",
    default_speed: 1,
    default_stability: 0.58,
    default_similarity_boost: 0.78
  },
  {
    id: "ai-founder",
    name: "AI Founder",
    provider: "elevenlabs",
    voice_id: defaultVoiceId,
    description: "Confident, energetic, and visionary.",
    use_case: "Product demo, startup-style narration",
    default_speed: 1.05,
    default_stability: 0.5,
    default_similarity_boost: 0.76
  },
  {
    id: "calm-educator",
    name: "Calm Educator",
    provider: "elevenlabs",
    voice_id: defaultVoiceId,
    description: "Slow, clear, and instructional.",
    use_case: "Tutorial walkthroughs",
    default_speed: 0.92,
    default_stability: 0.68,
    default_similarity_boost: 0.8
  },
  {
    id: "futuristic-narrator",
    name: "Futuristic Narrator",
    provider: "elevenlabs",
    voice_id: defaultVoiceId,
    description: "Cinematic, dramatic, and modern.",
    use_case: "AI automation demos",
    default_speed: 0.98,
    default_stability: 0.45,
    default_similarity_boost: 0.74
  },
  {
    id: "technical-explainer",
    name: "Technical Explainer",
    provider: "elevenlabs",
    voice_id: defaultVoiceId,
    description: "Precise, direct, and slightly slower.",
    use_case: "Architecture, API, workflow demos",
    default_speed: 0.94,
    default_stability: 0.62,
    default_similarity_boost: 0.79
  }
];

await Promise.all([
  mkdir(dataDir, { recursive: true }),
  mkdir(path.join(storageDir, "audio"), { recursive: true }),
  mkdir(path.join(storageDir, "scripts"), { recursive: true }),
  mkdir(path.join(storageDir, "exports"), { recursive: true }),
  mkdir(path.join(storageDir, "uploads"), { recursive: true })
]);

const db = new DatabaseSync(path.join(dataDir, "voiceover.db"));

db.exec(`
  DROP TABLE IF EXISTS projects;

  CREATE TABLE IF NOT EXISTS voiceover_projects (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    original_script TEXT NOT NULL,
    optimized_script TEXT NOT NULL,
    personality TEXT NOT NULL,
    platform TEXT NOT NULL DEFAULT 'product_demo',
    voice_provider TEXT NOT NULL,
    voice_id TEXT NOT NULL,
    audio_file_path TEXT,
    script_hash TEXT,
    status TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT ''
  );
`);

const projectColumns = db.prepare("PRAGMA table_info(voiceover_projects)").all();
if (!projectColumns.some((column) => column.name === "script_hash")) {
  db.exec("ALTER TABLE voiceover_projects ADD COLUMN script_hash TEXT");
}
if (!projectColumns.some((column) => column.name === "platform")) {
  db.exec("ALTER TABLE voiceover_projects ADD COLUMN platform TEXT NOT NULL DEFAULT 'product_demo'");
}

db.exec(`
  CREATE INDEX IF NOT EXISTS idx_voiceover_projects_updated_at
    ON voiceover_projects(updated_at);

  CREATE INDEX IF NOT EXISTS idx_voiceover_projects_script_hash
    ON voiceover_projects(script_hash);

  CREATE TABLE IF NOT EXISTS voice_profiles (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    provider TEXT NOT NULL,
    voice_id TEXT NOT NULL,
    description TEXT NOT NULL,
    use_case TEXT NOT NULL,
    default_speed REAL NOT NULL,
    default_stability REAL NOT NULL,
    default_similarity_boost REAL NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`);

const insertProfile = db.prepare(`
  INSERT OR IGNORE INTO voice_profiles (
    id, name, provider, voice_id, description, use_case,
    default_speed, default_stability, default_similarity_boost, created_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

for (const profile of defaultVoiceProfiles) {
  insertProfile.run(
    profile.id,
    profile.name,
    profile.provider,
    profile.voice_id,
    profile.description,
    profile.use_case,
    profile.default_speed,
    profile.default_stability,
    profile.default_similarity_boost,
    now
  );
}

db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)").run(
  "default_tts_provider",
  process.env.DEFAULT_TTS_PROVIDER || "elevenlabs"
);
db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)").run(
  "require_confirmation_over_3000",
  "true"
);
db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)").run(
  "default_voice_personality",
  "professional-consultant"
);
db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)").run(
  "default_output_folder",
  "storage/audio"
);
db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)").run(
  "max_script_warning_threshold",
  "5000"
);

console.log(`Initialized SQLite database at ${path.join(dataDir, "voiceover.db")}`);
