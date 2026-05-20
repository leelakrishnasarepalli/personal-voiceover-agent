"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Copy, Download, ExternalLink, Play, Plus, RefreshCcw, Search, Trash2 } from "lucide-react";
import { AppShell } from "../components/AppShell";
import { VoiceoverProject } from "@/lib/types";

type ProjectWithAudio = VoiceoverProject & { audioUrl?: string };

const platformLabels: Record<string, string> = {
  linkedin: "LinkedIn",
  youtube: "YouTube",
  tutorial: "Tutorial",
  product_demo: "Product Demo"
};

export default function ProjectHistory() {
  const [projects, setProjects] = useState<ProjectWithAudio[]>([]);
  const [selectedProject, setSelectedProject] = useState<ProjectWithAudio | undefined>();
  const [query, setQuery] = useState("");
  const [personalityFilter, setPersonalityFilter] = useState("all");
  const [platformFilter, setPlatformFilter] = useState("all");
  const [status, setStatus] = useState("Ready");
  const [busy, setBusy] = useState(false);

  async function loadProjects() {
    const response = await fetch("/api/projects");
    const nextProjects = await response.json();
    setProjects(nextProjects);
    setSelectedProject((current) => {
      if (!current) return nextProjects[0];
      return nextProjects.find((project: ProjectWithAudio) => project.id === current.id) || nextProjects[0];
    });
  }

  useEffect(() => {
    loadProjects().catch(() => setStatus("Could not load projects."));
  }, []);

  const personalities = useMemo(
    () => Array.from(new Set(projects.map((project) => project.personality).filter(Boolean))).sort(),
    [projects]
  );

  const platforms = useMemo(
    () => Array.from(new Set(projects.map((project) => project.platform || "product_demo"))).sort(),
    [projects]
  );

  const filteredProjects = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return projects.filter((project) => {
      const matchesQuery = !normalizedQuery || project.title.toLowerCase().includes(normalizedQuery);
      const matchesPersonality = personalityFilter === "all" || project.personality === personalityFilter;
      const matchesPlatform = platformFilter === "all" || (project.platform || "product_demo") === platformFilter;
      return matchesQuery && matchesPersonality && matchesPlatform;
    });
  }, [personalityFilter, platformFilter, projects, query]);

  async function updateSelectedProject(updates: Partial<ProjectWithAudio>) {
    if (!selectedProject) return;
    setSelectedProject({ ...selectedProject, ...updates });
  }

  async function saveSelectedProject() {
    if (!selectedProject) return;
    setBusy(true);
    setStatus("Saving project...");
    const response = await fetch("/api/projects", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(selectedProject)
    });
    const saved = await response.json();
    setBusy(false);
    if (!response.ok) {
      setStatus(saved.error || "Could not save project.");
      return;
    }
    setSelectedProject(saved);
    await loadProjects();
    setStatus("Project saved.");
  }

  async function regenerateProject(project = selectedProject) {
    if (!project) return;
    setBusy(true);
    setStatus("Regenerating voiceover...");
    const response = await fetch("/api/generate-voiceover", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectId: project.id,
        title: project.title,
        script: project.optimizedScript || project.originalScript,
        personality: project.personality,
        voiceId: project.voiceId,
        platform: project.platform || "product_demo",
        notes: project.notes
      })
    });
    const result = await response.json();
    setBusy(false);
    if (!response.ok) {
      setStatus(result.error || "Regeneration failed.");
      return;
    }
    const savedResponse = await fetch("/api/projects", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...project,
        audioFilePath: result.localFilePath,
        status: "generated"
      })
    });
    const saved = await savedResponse.json();
    setSelectedProject(saved);
    await loadProjects();
    setStatus(result.cached ? "Reused cached audio." : "Regenerated voiceover.");
  }

  async function duplicateProject(project: ProjectWithAudio) {
    setBusy(true);
    setStatus("Duplicating project...");
    const response = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: `${project.title} copy`,
        originalScript: project.originalScript,
        optimizedScript: project.optimizedScript,
        personality: project.personality,
        platform: project.platform || "product_demo",
        voiceProvider: project.voiceProvider,
        voiceId: project.voiceId,
        status: project.optimizedScript ? "optimized" : "draft",
        notes: project.notes
      })
    });
    const duplicated = await response.json();
    setBusy(false);
    if (!response.ok) {
      setStatus(duplicated.error || "Could not duplicate project.");
      return;
    }
    setSelectedProject(duplicated);
    await loadProjects();
    setStatus("Duplicated for new demo.");
  }

  async function deleteSelectedProject(project: ProjectWithAudio) {
    if (!window.confirm(`Delete "${project.title}" from project history?`)) return;
    setBusy(true);
    setStatus("Deleting project...");
    const response = await fetch("/api/projects", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: project.id })
    });
    setBusy(false);
    if (!response.ok) {
      setStatus("Could not delete project.");
      return;
    }
    setSelectedProject(undefined);
    await loadProjects();
    setStatus("Project deleted.");
  }

  return (
    <AppShell>
      <div className="mx-auto grid max-w-7xl gap-6">
        <header className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">Project History</p>
            <h2 className="mt-1 text-3xl font-bold">Reusable demo voiceover library</h2>
          </div>
          <Link
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 font-semibold text-white hover:bg-teal-800"
            href="/"
          >
            <Plus size={18} />
            New Voiceover
          </Link>
        </header>

        <section className="grid gap-3 rounded-lg border border-stone-200 bg-white p-4 shadow-sm lg:grid-cols-[1fr_220px_200px]">
          <label className="relative">
            <Search className="pointer-events-none absolute left-3 top-3 text-stone-400" size={18} />
            <input
              className="min-h-11 w-full rounded-lg border border-stone-300 bg-white pl-10 pr-3 outline-none focus:border-teal-700"
              placeholder="Search by title..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <select
            className="min-h-11 rounded-lg border border-stone-300 bg-white px-3 outline-none focus:border-teal-700"
            value={personalityFilter}
            onChange={(event) => setPersonalityFilter(event.target.value)}
          >
            <option value="all">All personalities</option>
            {personalities.map((personality) => (
              <option key={personality} value={personality}>{personality}</option>
            ))}
          </select>
          <select
            className="min-h-11 rounded-lg border border-stone-300 bg-white px-3 outline-none focus:border-teal-700"
            value={platformFilter}
            onChange={(event) => setPlatformFilter(event.target.value)}
          >
            <option value="all">All platforms</option>
            {platforms.map((platform) => (
              <option key={platform} value={platform}>{platformLabels[platform] || platform}</option>
            ))}
          </select>
        </section>

        <section className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_460px]">
          <div className="grid content-start gap-4">
            {filteredProjects.map((project) => (
              <article
                className={`rounded-lg border bg-white p-4 shadow-sm ${selectedProject?.id === project.id ? "border-teal-600" : "border-stone-200"}`}
                key={project.id}
              >
                <div className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
                  <div className="min-w-0">
                    <h3 className="truncate text-lg font-bold">{project.title}</h3>
                    <p className="mt-1 text-sm text-stone-500">
                      {project.personality} · {platformLabels[project.platform || "product_demo"] || project.platform || "Product Demo"}
                    </p>
                    <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-stone-400">
                      Created {new Date(project.createdAt).toLocaleDateString()} · {(project.optimizedScript || project.originalScript).length.toLocaleString()} chars · {project.audioUrl ? "Audio ready" : "No audio"}
                    </p>
                  </div>
                  <span className="rounded-full bg-stone-100 px-3 py-1 text-sm font-semibold capitalize text-stone-700">
                    {project.status}
                  </span>
                </div>

                {project.audioUrl && <audio className="mt-4 w-full" controls src={project.audioUrl} />}

                <div className="mt-4 flex flex-wrap gap-2">
                  <button className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-stone-300 bg-white px-3 text-sm font-semibold hover:bg-stone-50" onClick={() => setSelectedProject(project)}>
                    <ExternalLink size={16} />
                    Open
                  </button>
                  <button className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-stone-300 bg-white px-3 text-sm font-semibold hover:bg-stone-50" disabled={!project.audioUrl} onClick={() => setSelectedProject(project)}>
                    <Play size={16} />
                    Play
                  </button>
                  <button className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-stone-300 bg-white px-3 text-sm font-semibold hover:bg-stone-50 disabled:opacity-50" disabled={busy} onClick={() => regenerateProject(project)}>
                    <RefreshCcw size={16} />
                    Regenerate
                  </button>
                  <button className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-stone-300 bg-white px-3 text-sm font-semibold hover:bg-stone-50 disabled:opacity-50" disabled={busy} onClick={() => duplicateProject(project)}>
                    <Copy size={16} />
                    Duplicate for New Demo
                  </button>
                  <button className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50" disabled={busy} onClick={() => deleteSelectedProject(project)}>
                    <Trash2 size={16} />
                    Delete
                  </button>
                  {project.audioUrl && (
                    <a className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-stone-900 px-3 text-sm font-semibold text-white hover:bg-stone-800" href={project.audioUrl} download>
                      <Download size={16} />
                      Download MP3
                    </a>
                  )}
                </div>
              </article>
            ))}

            {filteredProjects.length === 0 && (
              <div className="grid min-h-64 place-items-center rounded-lg border border-dashed border-stone-300 bg-white text-center text-stone-500">
                <p>No projects match the current filters.</p>
              </div>
            )}
          </div>

          <aside className="grid content-start gap-4 rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
            <div>
              <h3 className="text-lg font-bold">Open Project</h3>
              <p className="mt-1 text-sm text-stone-500">{status}</p>
            </div>

            {!selectedProject && <p className="text-sm text-stone-500">Select a project to view scripts, audio, and delivery notes.</p>}

            {selectedProject && (
              <div className="grid gap-4">
                <label className="grid gap-2">
                  <span className="text-sm font-bold">Title</span>
                  <input className="min-h-11 rounded-lg border border-stone-300 px-3 outline-none focus:border-teal-700" value={selectedProject.title} onChange={(event) => updateSelectedProject({ title: event.target.value })} />
                </label>

                <label className="grid gap-2">
                  <span className="text-sm font-bold">Original Script</span>
                  <textarea className="min-h-40 resize-none rounded-lg border border-stone-300 p-3 text-sm leading-6 outline-none focus:border-teal-700" value={selectedProject.originalScript} onChange={(event) => updateSelectedProject({ originalScript: event.target.value })} />
                </label>

                <label className="grid gap-2">
                  <span className="text-sm font-bold">Optimized Script</span>
                  <textarea className="min-h-40 resize-none rounded-lg border border-stone-300 p-3 text-sm leading-6 outline-none focus:border-teal-700" value={selectedProject.optimizedScript} onChange={(event) => updateSelectedProject({ optimizedScript: event.target.value })} />
                </label>

                <label className="grid gap-2">
                  <span className="text-sm font-bold">Delivery Notes</span>
                  <textarea className="min-h-24 resize-none rounded-lg border border-stone-300 p-3 text-sm leading-6 outline-none focus:border-teal-700" value={selectedProject.notes} onChange={(event) => updateSelectedProject({ notes: event.target.value })} />
                </label>

                {selectedProject.audioUrl && <audio controls className="w-full" src={selectedProject.audioUrl} />}

                <div className="grid gap-2">
                  <a className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-stone-900 px-3 font-semibold text-white hover:bg-stone-800 ${selectedProject.audioUrl ? "" : "pointer-events-none opacity-50"}`} href={selectedProject.audioUrl || "#"} download>
                    <Download size={16} />
                    Download MP3
                  </a>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button className="min-h-11 rounded-lg bg-teal-700 px-3 font-semibold text-white hover:bg-teal-800 disabled:opacity-50" disabled={busy} onClick={saveSelectedProject}>
                    Save
                  </button>
                  <button className="min-h-11 rounded-lg border border-stone-300 bg-white px-3 font-semibold hover:bg-stone-50 disabled:opacity-50" disabled={busy} onClick={() => regenerateProject(selectedProject)}>
                    Regenerate
                  </button>
                </div>
                <button className="min-h-11 rounded-lg border border-stone-300 bg-white px-3 font-semibold hover:bg-stone-50 disabled:opacity-50" disabled={busy} onClick={() => duplicateProject(selectedProject)}>
                  Duplicate for New Demo
                </button>

              </div>
            )}
          </aside>
        </section>
      </div>
    </AppShell>
  );
}
