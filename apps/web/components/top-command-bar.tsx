"use client";

import { Download, FolderKanban, Plus, UserRound } from "lucide-react";
import Link from "next/link";
import { ChangeEvent, FormEvent, useState } from "react";
import { ControlButton } from "@/components/control-button";
import { exportJsonFile } from "@/lib/storage-adapter";
import { captureTypes, type CaptureType } from "@/lib/types";
import { useWarRoomStore } from "@/lib/store";

export function TopCommandBar() {
  const project = useWarRoomStore((state) => state.project);
  const projects = useWarRoomStore((state) => state.projects);
  const currentProjectId = useWarRoomStore((state) => state.currentProjectId);
  const quickCapture = useWarRoomStore((state) => state.quickCapture);
  const exportDocument = useWarRoomStore((state) => state.exportDocument);
  const openProject = useWarRoomStore((state) => state.openProject);
  const returnToStartMenu = useWarRoomStore((state) => state.returnToStartMenu);
  const [body, setBody] = useState("");
  const [type, setType] = useState<CaptureType>("Note");

  function submit(event: FormEvent) {
    event.preventDefault();
    quickCapture(body, type);
    setBody("");
  }

  async function exportJson() {
    const filename = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "dev-warroom"}.json`;
    await exportJsonFile(filename, exportDocument());
  }

  async function changeProject(event: ChangeEvent<HTMLSelectElement>) {
    await openProject(event.target.value);
  }

  return (
    <header className="grid min-h-[104px] grid-cols-1 gap-3 border-b border-slate-800/80 bg-board-900/95 px-4 py-3 lg:grid-cols-[250px_minmax(320px,1fr)_minmax(430px,auto)] lg:items-center">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded border border-cyan-400/30 bg-cyan-400/10 text-cyan-100 shadow-glow">
          <Plus size={17} />
        </div>
        <div className="min-w-0">
          <div className="text-[11px] uppercase text-slate-500">Project</div>
          <select value={currentProjectId ?? project.id} onChange={changeProject} className="w-full bg-transparent text-sm font-semibold text-slate-100 outline-none">
            {projects.length ? (
              projects.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))
            ) : (
              <option value={project.id}>{project.name}</option>
            )}
          </select>
        </div>
      </div>

      <form onSubmit={submit} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_170px_92px]">
        <input
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder="Describe an idea, task, bug, design note, or architecture question..."
          className="h-11 rounded border border-slate-700/80 bg-board-950/80 px-3 text-sm text-slate-100 outline-none ring-cyan-400/20 transition placeholder:text-slate-600 focus:border-cyan-400/50 focus:ring-4"
        />
        <select
          value={type}
          onChange={(event) => setType(event.target.value as CaptureType)}
          className="h-11 rounded border border-slate-700/80 bg-board-950/80 px-2 text-sm text-slate-200 outline-none"
        >
          {captureTypes.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <ControlButton type="submit" className="h-11">
          Add
        </ControlButton>
      </form>

      <div className="flex flex-wrap items-center justify-start gap-2 lg:justify-end">
        <button title="Project menu" onClick={returnToStartMenu} className="inline-flex h-10 w-10 items-center justify-center rounded border border-slate-700/80 text-slate-400 hover:border-slate-500 hover:text-white">
          <FolderKanban size={17} />
        </button>
        <Link className="inline-flex h-10 items-center rounded border border-slate-700/80 px-4 text-sm text-slate-300 hover:border-slate-500" href="/">
          Board
        </Link>
        <Link className="inline-flex h-10 items-center rounded border border-slate-700/80 px-4 text-sm text-slate-300 hover:border-slate-500" href="/tasks">
          Tasks
        </Link>
        <Link className="inline-flex h-10 items-center rounded border border-slate-700/80 px-4 text-sm text-slate-300 hover:border-slate-500" href="/decisions">
          Decisions
        </Link>
        <Link className="inline-flex h-10 items-center rounded border border-slate-700/80 px-4 text-sm text-slate-300 hover:border-slate-500" href="/shortcuts">
          Shortcuts
        </Link>
        <button title="Export JSON" onClick={exportJson} className="inline-flex h-10 w-10 items-center justify-center rounded border border-slate-700/80 text-slate-400 hover:border-slate-500 hover:text-white">
          <Download size={17} />
        </button>
        <div className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-700 bg-board-800 text-slate-300">
          <UserRound size={15} />
        </div>
      </div>
    </header>
  );
}
