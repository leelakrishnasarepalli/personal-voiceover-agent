import { promises as fs } from "fs";
import path from "path";

export const dataDir = path.join(process.cwd(), "data");
export const storageDir = path.join(process.cwd(), "storage");
export const audioDir = path.join(storageDir, "audio");
export const scriptsDir = path.join(storageDir, "scripts");
export const exportsDir = path.join(storageDir, "exports");
export const uploadsDir = path.join(storageDir, "uploads");

export async function ensureLocalStorage() {
  await Promise.all([
    fs.mkdir(dataDir, { recursive: true }),
    fs.mkdir(audioDir, { recursive: true }),
    fs.mkdir(scriptsDir, { recursive: true }),
    fs.mkdir(exportsDir, { recursive: true }),
    fs.mkdir(uploadsDir, { recursive: true })
  ]);
}

export async function saveScriptFile(projectId: string, script: string) {
  await ensureLocalStorage();
  const filePath = path.join(scriptsDir, `${projectId}.txt`);
  await fs.writeFile(filePath, script, "utf8");
  return filePath;
}

export function storageUrl(filePath?: string) {
  if (!filePath) return undefined;
  const relative = path.relative(storageDir, filePath).split(path.sep).join("/");
  return `/api/storage/${relative}`;
}
