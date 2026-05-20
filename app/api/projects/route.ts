import { NextRequest, NextResponse } from "next/server";
import { deleteProject, getVoiceProfile, listProjects, upsertProject } from "@/lib/db";
import { saveScriptFile, storageUrl } from "@/lib/storage";
import { createScriptHash } from "@/lib/costControl";

export const runtime = "nodejs";

function projectResponse(project: Awaited<ReturnType<typeof upsertProject>>) {
  return {
    ...project,
    audioUrl: storageUrl(project.audioFilePath)
  };
}

export async function GET() {
  const projects = await listProjects();
  return NextResponse.json(projects.map((project) => ({
    ...project,
    audioUrl: storageUrl(project.audioFilePath)
  })));
}

export async function POST(request: NextRequest) {
  const input = await request.json();
  const id = input.id || crypto.randomUUID();
  const scriptPath = input.originalScript
    ? await saveScriptFile(id, input.optimizedScript || input.originalScript)
    : input.scriptPath;
  const voiceProfile = input.voiceProfileId ? await getVoiceProfile(input.voiceProfileId) : undefined;
  const personality = input.personality || voiceProfile?.name;
  const voiceProvider = input.voiceProvider || voiceProfile?.provider;
  const voiceId = input.voiceId || voiceProfile?.voiceId;
  const scriptHash = input.scriptHash || (input.audioFilePath || input.audioPath
    ? createScriptHash({
      optimizedScript: input.optimizedScript || input.originalScript || "",
      voiceProvider: voiceProvider || "elevenlabs",
      voiceId: voiceId || "",
      personality: personality || "Professional Consultant"
    })
    : undefined);
  const project = await upsertProject({
    ...input,
    id,
    scriptPath,
    personality,
    platform: input.platform || "product_demo",
    voiceProvider,
    voiceId,
    audioFilePath: input.audioFilePath || input.audioPath,
    scriptHash
  });
  return NextResponse.json(projectResponse(project));
}

export async function PUT(request: NextRequest) {
  const input = await request.json();
  if (!input.id) {
    return NextResponse.json({ error: "Project id is required." }, { status: 400 });
  }
  const project = await upsertProject(input);
  return NextResponse.json(projectResponse(project));
}

export async function DELETE(request: NextRequest) {
  const { id } = await request.json();
  if (!id) {
    return NextResponse.json({ error: "Project id is required." }, { status: 400 });
  }
  await deleteProject(id);
  return NextResponse.json({ ok: true });
}
