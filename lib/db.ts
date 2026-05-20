import path from "path";
import { DatabaseSync } from "node:sqlite";
import { ensureLocalStorage, dataDir } from "./storage";
import { VoiceoverProject, VoiceProfile } from "./types";
import { defaultVoiceProfiles } from "./voiceProfiles";

type Statement = {
  all(...values: unknown[]): unknown[];
  get(...values: unknown[]): unknown;
  run(...values: unknown[]): unknown;
};

type DatabaseSyncCtor = new (path: string) => {
  exec(sql: string): void;
  prepare(sql: string): Statement;
};

let db: InstanceType<DatabaseSyncCtor> | undefined;

export async function getDb() {
  if (db) return db;
  await ensureLocalStorage();
  db = new DatabaseSync(path.join(dataDir, "voiceover.db"));
  initializeSchema(db);
  seedVoiceProfiles(db);
  seedSettings(db);
  return db;
}

export async function initializeDatabase() {
  db = undefined;
  await getDb();
}

function initializeSchema(database: InstanceType<DatabaseSyncCtor>) {
  database.exec(`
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
  ensureColumn(database, "voiceover_projects", "script_hash", "TEXT");
  ensureColumn(database, "voiceover_projects", "platform", "TEXT NOT NULL DEFAULT 'product_demo'");
}

function ensureColumn(database: InstanceType<DatabaseSyncCtor>, table: string, column: string, definition: string) {
  const columns = database.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (!columns.some((item) => item.name === column)) {
    database.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

function seedVoiceProfiles(database: InstanceType<DatabaseSyncCtor>) {
  const statement = database.prepare(`
    INSERT OR IGNORE INTO voice_profiles (
      id, name, provider, voice_id, description, use_case,
      default_speed, default_stability, default_similarity_boost, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const profile of defaultVoiceProfiles) {
    statement.run(
      profile.id,
      profile.name,
      profile.provider,
      profile.voiceId,
      profile.description,
      profile.useCase,
      profile.defaultSpeed,
      profile.defaultStability,
      profile.defaultSimilarityBoost,
      profile.createdAt
    );
  }
}

function seedSettings(database: InstanceType<DatabaseSyncCtor>) {
  database.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)").run(
    "default_tts_provider",
    process.env.DEFAULT_TTS_PROVIDER || "elevenlabs"
  );
  database.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)").run(
    "require_confirmation_over_3000",
    "true"
  );
  database.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)").run(
    "default_voice_personality",
    "professional-consultant"
  );
  database.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)").run(
    "default_output_folder",
    "storage/audio"
  );
  database.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)").run(
    "max_script_warning_threshold",
    "5000"
  );
}

function rowToProject(row: Record<string, string | number | null>): VoiceoverProject {
  return {
    id: String(row.id),
    title: String(row.title),
    originalScript: String(row.original_script || ""),
    optimizedScript: String(row.optimized_script || ""),
    personality: String(row.personality || ""),
    platform: String(row.platform || "product_demo"),
    voiceProvider: String(row.voice_provider || ""),
    voiceId: String(row.voice_id || ""),
    audioFilePath: row.audio_file_path ? String(row.audio_file_path) : undefined,
    scriptHash: row.script_hash ? String(row.script_hash) : undefined,
    status: String(row.status || "draft") as VoiceoverProject["status"],
    notes: String(row.notes || ""),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at)
  };
}

function rowToVoiceProfile(row: Record<string, string | number>): VoiceProfile {
  return {
    id: String(row.id),
    name: String(row.name),
    provider: String(row.provider),
    voiceId: String(row.voice_id),
    description: String(row.description),
    useCase: String(row.use_case),
    defaultSpeed: Number(row.default_speed),
    defaultStability: Number(row.default_stability),
    defaultSimilarityBoost: Number(row.default_similarity_boost),
    createdAt: String(row.created_at)
  };
}

export async function listProjects() {
  const database = await getDb();
  return database
    .prepare("SELECT * FROM voiceover_projects ORDER BY updated_at DESC")
    .all()
    .map((row) => rowToProject(row as Record<string, string | number | null>));
}

export async function getProject(id: string) {
  const database = await getDb();
  const row = database.prepare("SELECT * FROM voiceover_projects WHERE id = ?").get(id);
  return row ? rowToProject(row as Record<string, string | number | null>) : undefined;
}

export async function findProjectByScriptHash(scriptHash: string) {
  const database = await getDb();
  const row = database
    .prepare("SELECT * FROM voiceover_projects WHERE script_hash = ? AND audio_file_path IS NOT NULL ORDER BY updated_at DESC LIMIT 1")
    .get(scriptHash);
  return row ? rowToProject(row as Record<string, string | number | null>) : undefined;
}

export async function countGeneratedProjectsThisMonth() {
  const database = await getDb();
  const start = new Date();
  start.setUTCDate(1);
  start.setUTCHours(0, 0, 0, 0);
  const row = database
    .prepare("SELECT COUNT(*) as count FROM voiceover_projects WHERE status = 'generated' AND updated_at >= ?")
    .get(start.toISOString()) as { count: number };
  return Number(row.count || 0);
}

export async function createProject(input: Partial<VoiceoverProject>) {
  const now = new Date().toISOString();
  const project: VoiceoverProject = {
    id: input.id || crypto.randomUUID(),
    title: input.title || "Untitled voiceover",
    originalScript: input.originalScript || "",
    optimizedScript: input.optimizedScript || "",
    personality: input.personality || "Professional Consultant",
    platform: input.platform || "product_demo",
    voiceProvider: input.voiceProvider || "elevenlabs",
    voiceId: input.voiceId || process.env.DEFAULT_ELEVENLABS_VOICE_ID || "JBFqnCBsd6RMkjVDRZzb",
    audioFilePath: input.audioFilePath,
    scriptHash: input.scriptHash,
    status: input.status || "draft",
    notes: input.notes || "",
    createdAt: input.createdAt || now,
    updatedAt: input.updatedAt || now
  };

  const database = await getDb();
  database.prepare(`
    INSERT INTO voiceover_projects (
      id, title, original_script, optimized_script, personality, voice_provider,
      platform, voice_id, audio_file_path, script_hash, status, created_at, updated_at, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    project.id,
    project.title,
    project.originalScript,
    project.optimizedScript,
    project.personality,
    project.voiceProvider,
    project.platform,
    project.voiceId,
    project.audioFilePath || null,
    project.scriptHash || null,
    project.status,
    project.createdAt,
    project.updatedAt,
    project.notes
  );

  return project;
}

export async function updateProject(id: string, input: Partial<VoiceoverProject>) {
  const existing = await getProject(id);
  if (!existing) return undefined;
  const next: VoiceoverProject = {
    ...existing,
    ...input,
    id,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString()
  };

  const database = await getDb();
  database.prepare(`
    UPDATE voiceover_projects SET
      title = ?,
      original_script = ?,
      optimized_script = ?,
      personality = ?,
      platform = ?,
      voice_provider = ?,
      voice_id = ?,
      audio_file_path = ?,
      script_hash = ?,
      status = ?,
      updated_at = ?,
      notes = ?
    WHERE id = ?
  `).run(
    next.title,
    next.originalScript,
    next.optimizedScript,
    next.personality,
    next.platform,
    next.voiceProvider,
    next.voiceId,
    next.audioFilePath || null,
    next.scriptHash || null,
    next.status,
    next.updatedAt,
    next.notes,
    id
  );

  return next;
}

export async function upsertProject(input: Partial<VoiceoverProject>) {
  if (input.id && await getProject(input.id)) {
    return updateProject(input.id, input) as Promise<VoiceoverProject>;
  }
  return createProject(input);
}

export async function deleteProject(id: string) {
  const database = await getDb();
  database.prepare("DELETE FROM voiceover_projects WHERE id = ?").run(id);
}

export async function listVoiceProfiles() {
  const database = await getDb();
  return database
    .prepare(`
      SELECT * FROM voice_profiles
      ORDER BY CASE id
        WHEN 'professional-consultant' THEN 1
        WHEN 'ai-founder' THEN 2
        WHEN 'calm-educator' THEN 3
        WHEN 'futuristic-narrator' THEN 4
        WHEN 'technical-explainer' THEN 5
        ELSE 99
      END, created_at ASC, name ASC
    `)
    .all()
    .map((row) => rowToVoiceProfile(row as Record<string, string | number>));
}

export async function getVoiceProfile(id: string) {
  const database = await getDb();
  const row = database.prepare("SELECT * FROM voice_profiles WHERE id = ?").get(id);
  return row ? rowToVoiceProfile(row as Record<string, string | number>) : undefined;
}

export async function createVoiceProfile(input: Partial<VoiceProfile>) {
  const profile: VoiceProfile = {
    id: input.id || crypto.randomUUID(),
    name: input.name || "Untitled Voice Profile",
    provider: input.provider || "elevenlabs",
    voiceId: input.voiceId || process.env.DEFAULT_ELEVENLABS_VOICE_ID || "JBFqnCBsd6RMkjVDRZzb",
    description: input.description || "",
    useCase: input.useCase || "",
    defaultSpeed: input.defaultSpeed ?? 1,
    defaultStability: input.defaultStability ?? 0.58,
    defaultSimilarityBoost: input.defaultSimilarityBoost ?? 0.78,
    createdAt: input.createdAt || new Date().toISOString()
  };

  const database = await getDb();
  database.prepare(`
    INSERT INTO voice_profiles (
      id, name, provider, voice_id, description, use_case,
      default_speed, default_stability, default_similarity_boost, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    profile.id,
    profile.name,
    profile.provider,
    profile.voiceId,
    profile.description,
    profile.useCase,
    profile.defaultSpeed,
    profile.defaultStability,
    profile.defaultSimilarityBoost,
    profile.createdAt
  );

  return profile;
}

export async function updateVoiceProfile(id: string, input: Partial<VoiceProfile>) {
  const existing = await getVoiceProfile(id);
  if (!existing) return undefined;
  const next = { ...existing, ...input, id };
  const database = await getDb();
  database.prepare(`
    UPDATE voice_profiles SET
      name = ?,
      provider = ?,
      voice_id = ?,
      description = ?,
      use_case = ?,
      default_speed = ?,
      default_stability = ?,
      default_similarity_boost = ?
    WHERE id = ?
  `).run(
    next.name,
    next.provider,
    next.voiceId,
    next.description,
    next.useCase,
    next.defaultSpeed,
    next.defaultStability,
    next.defaultSimilarityBoost,
    id
  );
  return next;
}

export async function deleteVoiceProfile(id: string) {
  const database = await getDb();
  database.prepare("DELETE FROM voice_profiles WHERE id = ?").run(id);
}

export async function getSetting(key: string) {
  const database = await getDb();
  const row = database.prepare("SELECT value FROM settings WHERE key = ?").get(key) as
    | { value: string }
    | undefined;
  return row?.value;
}

export async function setSetting(key: string, value: string) {
  const database = await getDb();
  database.prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(key, value);
}
