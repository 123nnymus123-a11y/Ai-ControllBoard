"use client";

import {
  Copy,
  Download,
  FileUp,
  FolderOpen,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { ChangeEvent, FormEvent, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { ControlButton } from "@/components/control-button";
import { exportJsonFile } from "@/lib/storage-adapter";
import type { ProjectRecord } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";
import { useWarRoomStore } from "@/lib/store";

type SortMode = "recent" | "name" | "stage";

export function StartMenu() {
  const projects = useWarRoomStore((state) => state.projects);
  const currentProjectId = useWarRoomStore((state) => state.currentProjectId);
  const project = useWarRoomStore((state) => state.project);
  const projectSearch = useWarRoomStore((state) => state.projectSearch);
  const setProjectSearch = useWarRoomStore((state) => state.setProjectSearch);
  const createProject = useWarRoomStore((state) => state.createProject);
  const openProject = useWarRoomStore((state) => state.openProject);
  const duplicateProject = useWarRoomStore((state) => state.duplicateProject);
  const deleteProject = useWarRoomStore((state) => state.deleteProject);
  const renameProject = useWarRoomStore((state) => state.renameProject);
  const importProjectFromJson = useWarRoomStore((state) => state.importProjectFromJson);
  const exportDocument = useWarRoomStore((state) => state.exportDocument);
  const storageNotice = useWarRoomStore((state) => state.storageNotice);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [sortMode, setSortMode] = useState<SortMode>("recent");
  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<ProjectRecord | undefined>();
  const [editing, setEditing] = useState<ProjectRecord | undefined>();
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");

  const visibleProjects = useMemo(() => {
    const query = projectSearch.trim().toLowerCase();
    const filtered = query
      ? projects.filter((item) =>
          [item.name, item.description, item.stage].some((value) =>
            value.toLowerCase().includes(query),
          ),
        )
      : projects;

    return [...filtered].sort((a, b) => {
      if (sortMode === "name") return a.name.localeCompare(b.name);
      if (sortMode === "stage") return a.stage.localeCompare(b.stage);
      return Date.parse(b.lastOpenedAt) - Date.parse(a.lastOpenedAt);
    });
  }, [projectSearch, projects, sortMode]);

  async function submitNewProject(event: FormEvent) {
    event.preventDefault();
    await createProject({
      name: newName || "Untitled Dev WarRoom",
      description: newDescription,
    });
    setNewName("");
    setNewDescription("");
  }

  function startEdit(item: ProjectRecord) {
    setEditing(item);
    setEditName(item.name);
    setEditDescription(item.description);
  }

  async function submitEdit(event: FormEvent) {
    event.preventDefault();
    if (!editing) return;
    await renameProject(editing.id, {
      name: editName,
      description: editDescription,
    });
    setEditing(undefined);
  }

  async function exportCurrentProject() {
    const filename = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "dev-warroom"}.json`;
    await exportJsonFile(filename, exportDocument());
  }

  async function importFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    await importProjectFromJson(await file.text());
    event.target.value = "";
  }

  const recentProject = projects[0];

  return (
    <div className="min-h-screen bg-board-950 text-slate-100">
      <div className="border-b border-slate-800/80 bg-board-900/95 px-5 py-4">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="text-[11px] uppercase text-slate-500">AI Control Board</div>
            <h1 className="mt-1 text-2xl font-semibold tracking-normal">WarRoom Projects</h1>
          </div>
          <div className="flex flex-col items-start gap-2 lg:items-end">
            <div className="flex flex-wrap items-center gap-2">
              <ControlButton onClick={() => recentProject && openProject(recentProject.id)} disabled={!recentProject}>
                <FolderOpen size={16} /> Open recent
              </ControlButton>
              <ControlButton variant="ghost" onClick={() => fileInputRef.current?.click()}>
                <FileUp size={16} /> Import JSON
              </ControlButton>
              <ControlButton variant="ghost" onClick={exportCurrentProject} disabled={!currentProjectId}>
                <Download size={16} /> Export current
              </ControlButton>
            </div>
            {storageNotice && (
              <div
                className={cn(
                  "max-w-[560px] rounded border px-3 py-2 text-xs",
                  storageNotice.tone === "error" &&
                    "border-red-400/40 bg-red-400/10 text-red-100",
                  storageNotice.tone === "success" &&
                    "border-emerald-300/30 bg-emerald-300/10 text-emerald-100",
                  storageNotice.tone === "info" &&
                    "border-slate-600/60 bg-board-950/80 text-slate-300",
                )}
              >
                {storageNotice.message}
              </div>
            )}
          </div>
        </div>
      </div>

      <main className="mx-auto grid max-w-7xl gap-4 p-5 lg:grid-cols-[360px_minmax(0,1fr)]">
        <section className="border-r border-slate-800/70 pr-0 lg:pr-4">
          <form onSubmit={submitNewProject} className="space-y-3">
            <div>
              <div className="text-[11px] uppercase text-slate-500">New project</div>
              <div className="mt-1 text-sm font-semibold text-slate-200">Create a WarRoom</div>
            </div>
            <input
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              placeholder="Project name"
              className="h-11 w-full rounded border border-slate-700/80 bg-board-900 px-3 text-sm text-slate-100 outline-none ring-cyan-400/20 placeholder:text-slate-600 focus:border-cyan-400/50 focus:ring-4"
            />
            <textarea
              value={newDescription}
              onChange={(event) => setNewDescription(event.target.value)}
              placeholder="Short description"
              rows={4}
              className="w-full resize-none rounded border border-slate-700/80 bg-board-900 px-3 py-2 text-sm text-slate-100 outline-none ring-cyan-400/20 placeholder:text-slate-600 focus:border-cyan-400/50 focus:ring-4"
            />
            <ControlButton type="submit" className="w-full">
              <Plus size={16} /> New project
            </ControlButton>
          </form>

          <div className="mt-6 grid grid-cols-3 gap-2 border-t border-slate-800/80 pt-4 text-center">
            <Metric label="Projects" value={projects.length.toString()} />
            <Metric label="Active" value={currentProjectId ? "1" : "0"} />
            <Metric label="Stages" value={new Set(projects.map((item) => item.stage)).size.toString()} />
          </div>
        </section>

        <section className="min-w-0">
          <div className="mb-4 grid gap-3 lg:grid-cols-[minmax(240px,1fr)_220px]">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
              <input
                value={projectSearch}
                onChange={(event) => setProjectSearch(event.target.value)}
                placeholder="Search projects"
                className="h-11 w-full rounded border border-slate-700/80 bg-board-900 pl-9 pr-3 text-sm text-slate-100 outline-none ring-cyan-400/20 placeholder:text-slate-600 focus:border-cyan-400/50 focus:ring-4"
              />
            </label>
            <select
              value={sortMode}
              onChange={(event) => setSortMode(event.target.value as SortMode)}
              className="h-11 rounded border border-slate-700/80 bg-board-900 px-3 text-sm text-slate-200 outline-none"
            >
              <option value="recent">Sort by recent</option>
              <option value="name">Sort by name</option>
              <option value="stage">Sort by stage</option>
            </select>
          </div>

          {visibleProjects.length ? (
            <div className="grid gap-3">
              {visibleProjects.map((item) => (
                <ProjectRow
                  key={item.id}
                  item={item}
                  active={item.id === currentProjectId}
                  onOpen={() => openProject(item.id)}
                  onDuplicate={() => duplicateProject(item.id)}
                  onEdit={() => startEdit(item)}
                  onDelete={() => setDeleteTarget(item)}
                />
              ))}
            </div>
          ) : (
            <div className="flex min-h-[340px] flex-col items-center justify-center border border-dashed border-slate-700/80 bg-board-900/40 p-8 text-center">
              <div className="text-sm font-semibold text-slate-200">
                {projects.length ? "No projects match your search" : "No projects yet"}
              </div>
              <div className="mt-2 max-w-sm text-xs text-slate-500">
                {projects.length
                  ? "Clear the search field or use a different sort."
                  : "Create a project or import an exported WarRoom JSON file."}
              </div>
            </div>
          )}
        </section>
      </main>

      <input ref={fileInputRef} type="file" accept="application/json,.json" onChange={importFile} className="hidden" />

      {deleteTarget && (
        <ConfirmDelete
          project={deleteTarget}
          onCancel={() => setDeleteTarget(undefined)}
          onConfirm={async () => {
            await deleteProject(deleteTarget.id);
            setDeleteTarget(undefined);
          }}
        />
      )}

      {editing && (
        <EditProjectDialog
          name={editName}
          description={editDescription}
          onNameChange={setEditName}
          onDescriptionChange={setEditDescription}
          onSubmit={submitEdit}
          onClose={() => setEditing(undefined)}
        />
      )}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded border border-slate-800 bg-board-900 px-3 py-3">
      <div className="text-lg font-semibold text-slate-100">{value}</div>
      <div className="text-[11px] uppercase text-slate-500">{label}</div>
    </div>
  );
}

function ProjectRow({
  item,
  active,
  onOpen,
  onDuplicate,
  onEdit,
  onDelete,
}: {
  item: ProjectRecord;
  active: boolean;
  onOpen: () => void;
  onDuplicate: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <article className={cn("grid gap-3 rounded border bg-board-900 p-4 lg:grid-cols-[minmax(0,1fr)_260px]", active ? "border-cyan-400/40 shadow-glow" : "border-slate-800")}>
      <button onClick={onOpen} className="min-w-0 text-left">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="truncate text-base font-semibold text-slate-100">{item.name}</h2>
          {active && <span className="rounded border border-cyan-400/30 bg-cyan-400/10 px-2 py-0.5 text-[11px] uppercase text-cyan-100">Open</span>}
        </div>
        <p className="mt-1 line-clamp-2 text-sm text-slate-400">{item.description || "No description"}</p>
        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500">
          <span>{item.stage}</span>
          <span>Updated {formatDate(item.updatedAt)}</span>
          <span>Opened {formatDate(item.lastOpenedAt)}</span>
        </div>
      </button>
      <div className="flex items-center gap-3 lg:justify-end">
        <div className="w-24">
          <div className="mb-1 text-right text-xs text-slate-500">{item.progress}%</div>
          <div className="h-2 overflow-hidden rounded bg-board-950">
            <div className="h-full bg-cyan-300" style={{ width: `${item.progress}%` }} />
          </div>
        </div>
        <IconButton title="Rename" onClick={onEdit}>
          <Pencil size={15} />
        </IconButton>
        <IconButton title="Duplicate" onClick={onDuplicate}>
          <Copy size={15} />
        </IconButton>
        <IconButton title="Delete" onClick={onDelete} danger>
          <Trash2 size={15} />
        </IconButton>
      </div>
    </article>
  );
}

function IconButton({
  title,
  onClick,
  children,
  danger,
}: {
  title: string;
  onClick: () => void;
  children: ReactNode;
  danger?: boolean;
}) {
  return (
    <button
      title={title}
      onClick={onClick}
      className={cn(
        "inline-flex h-9 w-9 items-center justify-center rounded border border-slate-700/80 text-slate-400 hover:border-slate-500 hover:text-white",
        danger && "border-red-400/30 text-red-200 hover:border-red-300",
      )}
    >
      {children}
    </button>
  );
}

function ConfirmDelete({
  project,
  onCancel,
  onConfirm,
}: {
  project: ProjectRecord;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="w-[420px] max-w-full rounded border border-slate-700 bg-board-950 p-4 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-[11px] uppercase text-red-200">Delete project</div>
            <div className="mt-1 text-base font-semibold text-slate-100">{project.name}</div>
          </div>
          <button title="Close" onClick={onCancel} className="text-slate-500 hover:text-white">
            <X size={18} />
          </button>
        </div>
        <p className="mt-3 text-sm text-slate-400">This removes the local project document from this app.</p>
        <div className="mt-5 flex justify-end gap-2">
          <ControlButton variant="ghost" onClick={onCancel}>Cancel</ControlButton>
          <ControlButton variant="danger" onClick={onConfirm}>Delete</ControlButton>
        </div>
      </div>
    </div>
  );
}

function EditProjectDialog({
  name,
  description,
  onNameChange,
  onDescriptionChange,
  onSubmit,
  onClose,
}: {
  name: string;
  description: string;
  onNameChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onSubmit: (event: FormEvent) => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <form onSubmit={onSubmit} className="w-[460px] max-w-full rounded border border-slate-700 bg-board-950 p-4 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-[11px] uppercase text-slate-500">Project details</div>
            <div className="mt-1 text-base font-semibold text-slate-100">Rename project</div>
          </div>
          <button type="button" title="Close" onClick={onClose} className="text-slate-500 hover:text-white">
            <X size={18} />
          </button>
        </div>
        <input
          value={name}
          onChange={(event) => onNameChange(event.target.value)}
          className="mt-4 h-11 w-full rounded border border-slate-700/80 bg-board-900 px-3 text-sm text-slate-100 outline-none"
        />
        <textarea
          value={description}
          onChange={(event) => onDescriptionChange(event.target.value)}
          rows={4}
          className="mt-3 w-full resize-none rounded border border-slate-700/80 bg-board-900 px-3 py-2 text-sm text-slate-100 outline-none"
        />
        <div className="mt-5 flex justify-end gap-2">
          <ControlButton type="button" variant="ghost" onClick={onClose}>Cancel</ControlButton>
          <ControlButton type="submit">Save</ControlButton>
        </div>
      </form>
    </div>
  );
}
