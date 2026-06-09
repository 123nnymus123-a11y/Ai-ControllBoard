"use client";

import {
  BookOpen,
  GitBranch,
  LayoutDashboard,
  Link2,
  Maximize2,
  Minimize2,
  Plus,
  Search,
  Sparkles,
  Star,
  Tags,
  Trash2,
  X,
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { NotebookCategoryDashboardContent } from "@/components/notebook-category-dashboard";
import { categoryIcons } from "@/components/icons";
import { ControlButton } from "@/components/control-button";
import {
  captureTypes,
  interfaceFacets,
  visibleNoteCategories,
  type CaptureType,
  type Decision,
  type Note,
  type NoteCategory,
  type NotebookSurfaceId,
  type Task,
  type WarMapNode,
} from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";
import { useWarRoomStore } from "@/lib/store";

type Props = {
  mode?: "compact" | "expanded";
};

type NoteListItem = Pick<Note, "id" | "title" | "type" | "category" | "interfaceFacet" | "updatedAt">;

export function ProjectNotebook({ mode = "compact" }: Props) {
  const project = useWarRoomStore((state) => state.project);
  const notes = useWarRoomStore((state) => state.notes);
  const nodes = useWarRoomStore((state) => state.nodes);
  const tasks = useWarRoomStore((state) => state.tasks);
  const decisions = useWarRoomStore((state) => state.decisions);
  const selectedCategory = useWarRoomStore((state) => state.selectedCategory);
  const activeNotebookSurface = useWarRoomStore((state) => state.activeNotebookSurface);
  const selectedNoteId = useWarRoomStore((state) => state.selectedNoteId);
  const setSelectedNote = useWarRoomStore((state) => state.setSelectedNote);
  const openNotebookCategory = useWarRoomStore((state) => state.openNotebookCategory);
  const setActiveNotebookSurface = useWarRoomStore((state) => state.setActiveNotebookSurface);
  const noteSearch = useWarRoomStore((state) => state.noteSearch);
  const setNoteSearch = useWarRoomStore((state) => state.setNoteSearch);
  const noteTypeFilter = useWarRoomStore((state) => state.noteTypeFilter);
  const setNoteTypeFilter = useWarRoomStore((state) => state.setNoteTypeFilter);
  const addNote = useWarRoomStore((state) => state.addNote);
  const updateNote = useWarRoomStore((state) => state.updateNote);
  const deleteNote = useWarRoomStore((state) => state.deleteNote);
  const linkNoteToNode = useWarRoomStore((state) => state.linkNoteToNode);
  const unlinkNoteFromNode = useWarRoomStore((state) => state.unlinkNoteFromNode);
  const linkNoteToTask = useWarRoomStore((state) => state.linkNoteToTask);
  const unlinkNoteFromTask = useWarRoomStore((state) => state.unlinkNoteFromTask);
  const linkNoteToDecision = useWarRoomStore((state) => state.linkNoteToDecision);
  const unlinkNoteFromDecision = useWarRoomStore((state) => state.unlinkNoteFromDecision);
  const hidePanel = useWarRoomStore((state) => state.hidePanel);
  const setExpandedPanel = useWarRoomStore((state) => state.setExpandedPanel);
  const setFullscreenPanel = useWarRoomStore((state) => state.setFullscreenPanel);
  const [draft, setDraft] = useState("");

  const selectedNote = notes.find((note) => note.id === selectedNoteId);
  const filteredNotes = useMemo(
    () => filterNotes(notes, selectedCategory, noteSearch, noteTypeFilter),
    [noteSearch, noteTypeFilter, notes, selectedCategory],
  );
  const importantNotes = useMemo(() => notes.filter((note) => note.important), [notes]);
  const recentNotes = useMemo(() => [...notes].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 8), [notes]);
  const unlinkedNotes = useMemo(
    () => notes.filter((note) => isUnlinkedNote(note, nodes, tasks, decisions)),
    [decisions, nodes, notes, tasks],
  );

  useEffect(() => {
    if (selectedNoteId && !notes.some((note) => note.id === selectedNoteId)) {
      setSelectedNote(undefined);
    }
  }, [notes, selectedNoteId, setSelectedNote]);

  function createBlankNote(category = selectedCategory) {
    const id = addNote({
      title: "New notebook note",
      body: "",
      category,
      type: "Note",
      interfaceFacet: category === "Frontend" ? "Implementation" : undefined,
    });
    setSelectedNote(id);
    setExpandedPanel("notebook");
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const clean = draft.trim();
    if (!clean) return;
    addNote({
      title: clean.split(/\r?\n/)[0] ?? "Untitled note",
      body: clean,
      category: selectedCategory,
      type: "Note",
      interfaceFacet: selectedCategory === "Frontend" ? "Implementation" : undefined,
    });
    setDraft("");
  }

  function selectNote(id: string) {
    setSelectedNote(id);
    setExpandedPanel("notebook");
  }

  return (
    <aside className={cn("flex min-h-0 flex-col border-slate-800/80 bg-board-900", mode === "compact" ? "border-r" : "h-full border")}>
      <NotebookHeader
        mode={mode}
        noteSearch={noteSearch}
        setNoteSearch={setNoteSearch}
        createBlankNote={() => createBlankNote()}
        hidePanel={() => hidePanel("notebook")}
        setExpandedPanel={setExpandedPanel}
        setFullscreenPanel={setFullscreenPanel}
      />

      {mode === "expanded" ? (
        <div className="grid min-h-0 flex-1 grid-cols-[260px_minmax(0,1fr)_310px] overflow-hidden max-xl:grid-cols-[240px_minmax(0,1fr)] max-lg:block max-lg:overflow-y-auto">
          <NotebookSidebar
            notes={notes}
            selectedCategory={selectedCategory}
            activeNotebookSurface={activeNotebookSurface}
            noteTypeFilter={noteTypeFilter}
            setNoteTypeFilter={setNoteTypeFilter}
            openNotebookCategory={openNotebookCategory}
            setActiveNotebookSurface={setActiveNotebookSurface}
            setSelectedNote={setSelectedNote}
            importantNotes={importantNotes}
            recentNotes={recentNotes}
            unlinkedNotes={unlinkedNotes}
          />
          <section className="min-h-0 overflow-y-auto border-r border-slate-800/80 max-xl:border-r-0">
            {selectedNote ? (
              <NotebookEditor
                note={selectedNote}
                nodes={nodes}
                tasks={tasks}
                decisions={decisions}
                updateNote={updateNote}
                deleteNote={deleteNote}
                linkNoteToNode={linkNoteToNode}
                unlinkNoteFromNode={unlinkNoteFromNode}
                linkNoteToTask={linkNoteToTask}
                unlinkNoteFromTask={unlinkNoteFromTask}
                linkNoteToDecision={linkNoteToDecision}
                unlinkNoteFromDecision={unlinkNoteFromDecision}
              />
            ) : (
              <NotebookSurface
                projectName={project.name}
                notes={notes}
                nodes={nodes}
                tasks={tasks}
                decisions={decisions}
                activeSurface={activeNotebookSurface}
                createBlankNote={createBlankNote}
                setSelectedNote={setSelectedNote}
              />
            )}
          </section>
          <NotebookContextPanel
            className="max-xl:col-span-2 max-xl:border-t max-xl:border-slate-800/80 max-lg:border-t"
            selectedNote={selectedNote}
            filteredNotes={filteredNotes}
            importantNotes={importantNotes}
            recentNotes={recentNotes}
            linkedNodes={selectedNote ? linkedNodesFor(selectedNote, nodes) : []}
            linkedTasks={selectedNote ? linkedTasksFor(selectedNote, tasks) : []}
            linkedDecisions={selectedNote ? linkedDecisionsFor(selectedNote, decisions) : []}
            selectedNoteId={selectedNote?.id}
            onSelect={setSelectedNote}
          />
        </div>
      ) : (
        <CompactNotebook
          draft={draft}
          setDraft={setDraft}
          submit={submit}
          filteredNotes={filteredNotes}
          selectedCategory={selectedCategory}
          noteTypeFilter={noteTypeFilter}
          setNoteTypeFilter={setNoteTypeFilter}
          openNotebookCategory={openNotebookCategory}
          selectNote={selectNote}
          updateNote={updateNote}
          deleteNote={deleteNote}
          createBlankNote={() => createBlankNote()}
        />
      )}
    </aside>
  );
}

function NotebookHeader({
  mode,
  noteSearch,
  setNoteSearch,
  createBlankNote,
  hidePanel,
  setExpandedPanel,
  setFullscreenPanel,
}: {
  mode: "compact" | "expanded";
  noteSearch: string;
  setNoteSearch: (value: string) => void;
  createBlankNote: () => void;
  hidePanel: () => void;
  setExpandedPanel: (panelId?: "notebook") => void;
  setFullscreenPanel: (panelId?: "notebook") => void;
}) {
  return (
    <div className="border-b border-slate-800/80 p-3">
      <div className="mb-3 flex items-center justify-between gap-2">
        <button onClick={() => setExpandedPanel("notebook")} className="min-w-0 text-left" title="Open notebook focus">
          <div className="text-[11px] uppercase text-slate-500">Project Notebook</div>
          <div className="truncate text-sm font-semibold text-slate-100">{mode === "expanded" ? "Focused project brain" : "Project brain"}</div>
        </button>
        <div className="flex items-center gap-1">
          <button onClick={createBlankNote} className="rounded p-1 text-accent-300 hover:bg-accent-400/10" title="New note">
            <Plus size={16} />
          </button>
          <button onClick={() => (mode === "expanded" ? setFullscreenPanel(undefined) : setExpandedPanel("notebook"))} className="rounded p-1 text-slate-400 hover:bg-board-800 hover:text-slate-100" title={mode === "expanded" ? "Exit focus" : "Tap into notebook"}>
            {mode === "expanded" ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>
          <button onClick={hidePanel} className="rounded p-1 text-slate-500 hover:bg-danger-500/10 hover:text-danger-200" title="Remove notebook from layout">
            <X size={15} />
          </button>
        </div>
      </div>
      <label className="flex h-8 items-center gap-2 rounded border border-slate-700/80 bg-board-950/70 px-2 text-slate-500">
        <Search size={14} />
        <input value={noteSearch} onChange={(event) => setNoteSearch(event.target.value)} placeholder="Search notes" className="min-w-0 flex-1 bg-transparent text-xs text-slate-200 outline-none placeholder:text-slate-600" />
      </label>
    </div>
  );
}

function NotebookSidebar({
  notes,
  selectedCategory,
  activeNotebookSurface,
  noteTypeFilter,
  setNoteTypeFilter,
  openNotebookCategory,
  setActiveNotebookSurface,
  setSelectedNote,
  importantNotes,
  recentNotes,
  unlinkedNotes,
}: {
  notes: Note[];
  selectedCategory: NoteCategory;
  activeNotebookSurface: NotebookSurfaceId;
  noteTypeFilter: CaptureType | "All";
  setNoteTypeFilter: (type: CaptureType | "All") => void;
  openNotebookCategory: (category: NoteCategory) => void;
  setActiveNotebookSurface: (surface: NotebookSurfaceId) => void;
  setSelectedNote: (id?: string) => void;
  importantNotes: Note[];
  recentNotes: Note[];
  unlinkedNotes: Note[];
}) {
  return (
    <section className="min-h-0 overflow-y-auto border-r border-slate-800/80 p-3 max-lg:border-r-0">
      <button
        onClick={() => setActiveNotebookSurface("WarMap")}
        className={cn(
          "mb-3 grid w-full grid-cols-[20px_1fr_auto] items-center gap-2 rounded border px-2 py-2 text-left text-xs",
          activeNotebookSurface === "WarMap" ? "border-accent-400/25 bg-accent-400/10 text-accent-100" : "border-slate-800 bg-board-950/60 text-slate-400 hover:border-slate-700 hover:text-slate-200",
        )}
      >
        <LayoutDashboard size={14} />
        <span className="min-w-0 truncate">Project Brain</span>
        <span className="text-[11px] text-slate-500">{notes.length}</span>
      </button>

      <div className="mb-2 text-xs text-slate-500">{notes.length} notes across the project</div>
      <div className="space-y-1">
        {visibleNoteCategories.map((category) => {
          const Icon = categoryIcons[category];
          const count = notes.filter((note) => noteBelongsToCategory(note, category)).length;
          return (
            <button
              key={category}
              onClick={() => openNotebookCategory(category)}
              className={cn(
                "grid w-full grid-cols-[20px_1fr_auto] items-center gap-2 rounded px-2 py-2 text-left text-xs transition",
                activeNotebookSurface === category || selectedCategory === category
                  ? "border border-accent-400/25 bg-accent-400/10 text-accent-100"
                  : "text-slate-400 hover:bg-board-800/80 hover:text-slate-200",
              )}
            >
              <Icon size={14} />
              <span className="min-w-0 truncate">{category}</span>
              <span className="text-[11px] text-slate-500">{count}</span>
            </button>
          );
        })}
      </div>

      <div className="my-3 h-px bg-slate-800/80" />
      <select value={noteTypeFilter} onChange={(event) => setNoteTypeFilter(event.target.value as CaptureType | "All")} className="mb-3 h-8 w-full rounded border border-slate-700/80 bg-board-950 px-2 text-xs text-slate-300 outline-none">
        <option>All</option>
        {captureTypes.map((type) => (
          <option key={type}>{type}</option>
        ))}
      </select>

      <div className="space-y-2">
        <ShortcutButton label="Important" count={importantNotes.length} icon={<Star size={13} />} onClick={() => setSelectedNote(importantNotes[0]?.id)} disabled={!importantNotes.length} />
        <ShortcutButton label="Recent" count={recentNotes.length} icon={<BookOpen size={13} />} onClick={() => setSelectedNote(recentNotes[0]?.id)} disabled={!recentNotes.length} />
        <ShortcutButton label="Unlinked" count={unlinkedNotes.length} icon={<GitBranch size={13} />} onClick={() => setSelectedNote(unlinkedNotes[0]?.id)} disabled={!unlinkedNotes.length} />
      </div>
    </section>
  );
}

function ShortcutButton({ label, count, icon, onClick, disabled }: { label: string; count: number; icon: React.ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button onClick={onClick} disabled={disabled} className="grid w-full grid-cols-[20px_1fr_auto] items-center gap-2 rounded border border-slate-800 bg-board-950/60 px-2 py-2 text-left text-xs text-slate-400 hover:border-slate-700 hover:text-slate-200 disabled:cursor-not-allowed disabled:opacity-45">
      {icon}
      <span>{label}</span>
      <span className="text-[11px] text-slate-500">{count}</span>
    </button>
  );
}

function NotebookSurface({
  projectName,
  notes,
  nodes,
  tasks,
  decisions,
  activeSurface,
  createBlankNote,
  setSelectedNote,
}: {
  projectName: string;
  notes: Note[];
  nodes: WarMapNode[];
  tasks: Task[];
  decisions: Decision[];
  activeSurface: NotebookSurfaceId;
  createBlankNote: (category?: NoteCategory) => void;
  setSelectedNote: (id?: string) => void;
}) {
  if (activeSurface !== "WarMap") {
    const Icon = categoryIcons[activeSurface];
    return (
      <div className="flex min-h-full flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-slate-800/80 bg-board-900/45 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded border border-accent-400/25 bg-accent-400/10 text-accent-100">
              <Icon size={16} />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] uppercase text-slate-500">Notebook Surface</div>
              <h2 className="truncate text-base font-semibold text-slate-100">{activeSurface}</h2>
            </div>
          </div>
          <ControlButton onClick={() => createBlankNote(activeSurface)}>
            <Plus size={14} /> Note
          </ControlButton>
        </div>
        <NotebookCategoryDashboardContent category={activeSurface} />
      </div>
    );
  }

  const important = notes.filter((note) => note.important);
  const unlinked = notes.filter((note) => isUnlinkedNote(note, nodes, tasks, decisions));
  const coverage = visibleNoteCategories.filter((category) => notes.some((note) => noteBelongsToCategory(note, category))).length;
  const emptyNotes = notes.filter((note) => !note.body.trim());
  const recent = [...notes].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 6);

  return (
    <div className="min-h-full space-y-4 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] uppercase text-slate-500">Project Brain Overview</div>
          <h2 className="truncate text-xl font-semibold text-slate-100">{projectName}</h2>
        </div>
        <ControlButton onClick={() => createBlankNote()}>
          <Plus size={14} /> Note
        </ControlButton>
      </div>

      <section className="grid grid-cols-4 gap-3 max-xl:grid-cols-2 max-sm:grid-cols-1">
        <InsightCard label="Total notes" value={notes.length} />
        <InsightCard label="Important" value={important.length} tone="amber" />
        <InsightCard label="Unlinked" value={unlinked.length} tone="violet" />
        <InsightCard label="Category coverage" value={`${coverage}/${visibleNoteCategories.length}`} tone="green" />
      </section>

      <section className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Panel title="Recent Knowledge" icon={<BookOpen size={14} />}>
          <NoteMiniList notes={recent} empty="No notes yet" onSelect={setSelectedNote} />
        </Panel>
        <Panel title="Needs Attention" icon={<Sparkles size={14} />}>
          <div className="space-y-2">
            <AttentionRow label="Empty drafts" value={emptyNotes.length} />
            <AttentionRow label="Unlinked notes" value={unlinked.length} />
            <AttentionRow label="Categories without notes" value={visibleNoteCategories.length - coverage} />
          </div>
        </Panel>
      </section>

      <Panel title="Category Coverage" icon={<Tags size={14} />}>
        <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
          {visibleNoteCategories.map((category) => {
            const Icon = categoryIcons[category];
            const count = notes.filter((note) => noteBelongsToCategory(note, category)).length;
            return (
              <div key={category} className="grid grid-cols-[20px_1fr_auto] items-center gap-2 rounded border border-slate-800 bg-board-950/60 px-3 py-2 text-xs">
                <Icon size={13} className={count ? "text-accent-200" : "text-slate-600"} />
                <span className={count ? "truncate text-slate-200" : "truncate text-slate-500"}>{category}</span>
                <span className="text-slate-500">{count}</span>
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}

function NotebookEditor({
  note,
  nodes,
  tasks,
  decisions,
  updateNote,
  deleteNote,
  linkNoteToNode,
  unlinkNoteFromNode,
  linkNoteToTask,
  unlinkNoteFromTask,
  linkNoteToDecision,
  unlinkNoteFromDecision,
}: {
  note: Note;
  nodes: WarMapNode[];
  tasks: Task[];
  decisions: Decision[];
  updateNote: (id: string, patch: Partial<Note>) => void;
  deleteNote: (id: string) => void;
  linkNoteToNode: (noteId: string, nodeId: string) => void;
  unlinkNoteFromNode: (noteId: string, nodeId: string) => void;
  linkNoteToTask: (noteId: string, taskId: string) => void;
  unlinkNoteFromTask: (noteId: string, taskId: string) => void;
  linkNoteToDecision: (noteId: string, decisionId: string) => void;
  unlinkNoteFromDecision: (noteId: string, decisionId: string) => void;
}) {
  const linkedNodes = linkedNodesFor(note, nodes);
  const linkedTasks = linkedTasksFor(note, tasks);
  const linkedDecisions = linkedDecisionsFor(note, decisions);
  const linkedNodeIds = new Set(linkedNodes.map((node) => node.id));
  const linkedTaskIds = new Set(linkedTasks.map((task) => task.id));
  const linkedDecisionIds = new Set(linkedDecisions.map((decision) => decision.id));

  return (
    <div className="flex min-h-full flex-col p-4">
      <div className="mb-3 grid grid-cols-[1fr_auto] gap-2">
        <input value={note.title} onChange={(event) => updateNote(note.id, { title: event.target.value })} className="min-w-0 bg-transparent text-xl font-semibold text-slate-100 outline-none" />
        <button onClick={() => updateNote(note.id, { important: !note.important })} className={note.important ? "text-warning-300" : "text-slate-600 hover:text-warning-200"} title="Mark important">
          <Star size={18} fill={note.important ? "currentColor" : "none"} />
        </button>
      </div>

      <div className="mb-3 grid gap-2 md:grid-cols-4">
        <select
          value={note.category}
          onChange={(event) => {
            const category = event.target.value as NoteCategory;
            updateNote(note.id, {
              category,
              interfaceFacet: category === "Frontend" ? note.interfaceFacet ?? "Implementation" : undefined,
            });
          }}
          className="h-9 rounded border border-slate-800 bg-board-950 px-2 text-xs text-slate-300 outline-none"
        >
          {note.category === "Design Notes" && <option>Design Notes</option>}
          {visibleNoteCategories.map((category) => (
            <option key={category}>{category}</option>
          ))}
        </select>
        <select
          value={note.interfaceFacet ?? (note.category === "Design Notes" ? "Visual system" : note.category === "Frontend" ? "Implementation" : "")}
          onChange={(event) =>
            updateNote(note.id, {
              category: note.category === "Design Notes" ? "Frontend" : note.category,
              interfaceFacet: event.target.value ? (event.target.value as Note["interfaceFacet"]) : undefined,
            })
          }
          className="h-9 rounded border border-slate-800 bg-board-950 px-2 text-xs text-slate-300 outline-none"
        >
          <option value="">No interface facet</option>
          {interfaceFacets.map((facet) => (
            <option key={facet}>{facet}</option>
          ))}
        </select>
        <select value={note.type} onChange={(event) => updateNote(note.id, { type: event.target.value as CaptureType })} className="h-9 rounded border border-slate-800 bg-board-950 px-2 text-xs text-slate-300 outline-none">
          {captureTypes.map((type) => (
            <option key={type}>{type}</option>
          ))}
        </select>
        <input value={note.tags.join(", ")} onChange={(event) => updateNote(note.id, { tags: parseTags(event.target.value) })} placeholder="Tags, comma separated" className="h-9 rounded border border-slate-800 bg-board-950 px-2 text-xs text-slate-300 outline-none placeholder:text-slate-600" />
      </div>

      <textarea value={note.body} onChange={(event) => updateNote(note.id, { body: event.target.value })} placeholder="Develop the note..." className="min-h-[340px] flex-1 resize-none rounded border border-slate-800 bg-board-950/70 p-3 text-sm leading-6 text-slate-200 outline-none placeholder:text-slate-600" />

      <div className="mt-3 grid gap-3 xl:grid-cols-3">
        <LinkBlock
          title="WarMap nodes"
          empty="No linked nodes"
          selectLabel="Link node"
          items={linkedNodes.map((node) => ({ id: node.id, title: node.title, meta: node.category }))}
          candidates={nodes.filter((node) => !linkedNodeIds.has(node.id)).map((node) => ({ id: node.id, title: node.title }))}
          onLink={(id) => linkNoteToNode(note.id, id)}
          onUnlink={(id) => unlinkNoteFromNode(note.id, id)}
        />
        <LinkBlock
          title="Tasks"
          empty="No linked tasks"
          selectLabel="Link task"
          items={linkedTasks.map((task) => ({ id: task.id, title: task.title, meta: task.status }))}
          candidates={tasks.filter((task) => !linkedTaskIds.has(task.id)).map((task) => ({ id: task.id, title: task.title }))}
          onLink={(id) => linkNoteToTask(note.id, id)}
          onUnlink={(id) => unlinkNoteFromTask(note.id, id)}
        />
        <LinkBlock
          title="Decisions"
          empty="No linked decisions"
          selectLabel="Link decision"
          items={linkedDecisions.map((decision) => ({ id: decision.id, title: decision.title, meta: decision.status }))}
          candidates={decisions.filter((decision) => !linkedDecisionIds.has(decision.id)).map((decision) => ({ id: decision.id, title: decision.title }))}
          onLink={(id) => linkNoteToDecision(note.id, id)}
          onUnlink={(id) => unlinkNoteFromDecision(note.id, id)}
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3">
        <div className="text-[11px] uppercase text-slate-600">Created {formatDate(note.createdAt)} / Updated {formatDate(note.updatedAt)}</div>
        <ControlButton variant="danger" onClick={() => deleteNote(note.id)}>
          <Trash2 size={14} /> Delete
        </ControlButton>
      </div>
    </div>
  );
}

function NotebookContextPanel({
  className,
  selectedNote,
  filteredNotes,
  importantNotes,
  recentNotes,
  linkedNodes,
  linkedTasks,
  linkedDecisions,
  selectedNoteId,
  onSelect,
}: {
  className?: string;
  selectedNote?: Note;
  filteredNotes: NoteListItem[];
  importantNotes: NoteListItem[];
  recentNotes: NoteListItem[];
  linkedNodes: WarMapNode[];
  linkedTasks: Task[];
  linkedDecisions: Decision[];
  selectedNoteId?: string;
  onSelect: (id: string) => void;
}) {
  return (
    <section className={cn("min-h-0 overflow-y-auto p-3", className)}>
      <NoteList title="Filtered notes" notes={filteredNotes} selectedNoteId={selectedNoteId} onSelect={onSelect} />
      <NoteList title="Important" notes={importantNotes} selectedNoteId={selectedNoteId} onSelect={onSelect} />
      <NoteList title="Recent" notes={recentNotes} selectedNoteId={selectedNoteId} onSelect={onSelect} />
      {selectedNote && (
        <>
          <MetadataPanel note={selectedNote} />
          <LinkedList title="Linked nodes" items={linkedNodes.map((node) => `${node.title} / ${node.category}`)} />
          <LinkedList title="Linked tasks" items={linkedTasks.map((task) => `${task.title} / ${task.status}`)} />
          <LinkedList title="Linked decisions" items={linkedDecisions.map((decision) => `${decision.title} / ${decision.status}`)} />
        </>
      )}
    </section>
  );
}

function CompactNotebook({
  draft,
  setDraft,
  submit,
  filteredNotes,
  selectedCategory,
  noteTypeFilter,
  setNoteTypeFilter,
  openNotebookCategory,
  selectNote,
  updateNote,
  deleteNote,
  createBlankNote,
}: {
  draft: string;
  setDraft: (value: string) => void;
  submit: (event: FormEvent) => void;
  filteredNotes: Note[];
  selectedCategory: NoteCategory;
  noteTypeFilter: CaptureType | "All";
  setNoteTypeFilter: (type: CaptureType | "All") => void;
  openNotebookCategory: (category: NoteCategory) => void;
  selectNote: (id: string) => void;
  updateNote: (id: string, patch: Partial<Note>) => void;
  deleteNote: (id: string) => void;
  createBlankNote: () => void;
}) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-2">
      <CompactFilters selectedCategory={selectedCategory} openNotebookCategory={openNotebookCategory} noteTypeFilter={noteTypeFilter} setNoteTypeFilter={setNoteTypeFilter} />
      <form onSubmit={submit} className="mb-3 space-y-2 rounded border border-slate-800 bg-board-950/60 p-2">
        <textarea value={draft} onChange={(event) => setDraft(event.target.value)} rows={3} placeholder={`Add note to ${selectedCategory}`} className="w-full resize-none bg-transparent text-xs text-slate-200 outline-none placeholder:text-slate-600" />
        <ControlButton className="w-full" type="submit">
          Add note
        </ControlButton>
      </form>
      <div className="space-y-2">
        {filteredNotes.length === 0 ? (
          <div className="rounded border border-dashed border-slate-700/70 p-3 text-xs text-slate-500">
            <div>No notes in this view yet.</div>
            <button onClick={createBlankNote} className="mt-2 text-accent-200 hover:text-accent-100">Create one</button>
          </div>
        ) : (
          filteredNotes.map((note) => (
            <article key={note.id} className="rounded border border-slate-800 bg-board-950/70 p-3">
              <div className="mb-2 flex items-start justify-between gap-2">
                <button onClick={() => selectNote(note.id)} className="min-w-0 text-left">
                  <div className="truncate text-xs font-semibold text-slate-100">{note.title}</div>
                  <div className="text-[10px] uppercase text-slate-600">{note.type} / {formatDate(note.updatedAt)}</div>
                </button>
                <button onClick={() => updateNote(note.id, { important: !note.important })} className={note.important ? "text-warning-300" : "text-slate-600 hover:text-warning-200"} title="Mark important">
                  <Star size={14} fill={note.important ? "currentColor" : "none"} />
                </button>
              </div>
              <textarea value={note.body} onChange={(event) => updateNote(note.id, { body: event.target.value })} rows={3} className="mb-2 w-full resize-none rounded border border-slate-800 bg-board-900/80 p-2 text-xs text-slate-300 outline-none" />
              <button title="Delete note" onClick={() => deleteNote(note.id)} className="rounded border border-slate-800 px-2 py-1 text-slate-500 hover:border-danger-400/40 hover:text-danger-200">
                <Trash2 size={14} />
              </button>
            </article>
          ))
        )}
      </div>
    </div>
  );
}

function CompactFilters({
  selectedCategory,
  openNotebookCategory,
  noteTypeFilter,
  setNoteTypeFilter,
}: {
  selectedCategory: NoteCategory;
  openNotebookCategory: (category: NoteCategory) => void;
  noteTypeFilter: CaptureType | "All";
  setNoteTypeFilter: (type: CaptureType | "All") => void;
}) {
  return (
    <section>
      <div className="mb-2 grid grid-cols-2 gap-1">
        {visibleNoteCategories.map((category) => {
          const Icon = categoryIcons[category];
          return (
            <button
              key={category}
              onClick={() => openNotebookCategory(category)}
              className={cn(
                "flex min-w-0 items-center gap-2 rounded px-2 py-2 text-left text-xs transition",
                selectedCategory === category ? "border border-accent-400/25 bg-accent-400/10 text-accent-100" : "text-slate-400 hover:bg-board-800/80 hover:text-slate-200",
              )}
            >
              <Icon size={14} />
              <span className="min-w-0 truncate">{category}</span>
            </button>
          );
        })}
      </div>
      <select value={noteTypeFilter} onChange={(event) => setNoteTypeFilter(event.target.value as CaptureType | "All")} className="mb-3 h-8 w-full rounded border border-slate-700/80 bg-board-950 px-2 text-xs text-slate-300 outline-none">
        <option>All</option>
        {captureTypes.map((type) => (
          <option key={type}>{type}</option>
        ))}
      </select>
    </section>
  );
}

function LinkBlock({
  title,
  empty,
  selectLabel,
  items,
  candidates,
  onLink,
  onUnlink,
}: {
  title: string;
  empty: string;
  selectLabel: string;
  items: { id: string; title: string; meta: string }[];
  candidates: { id: string; title: string }[];
  onLink: (id: string) => void;
  onUnlink: (id: string) => void;
}) {
  return (
    <section className="rounded border border-slate-800 bg-board-950/50 p-2">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2 text-xs font-semibold text-slate-200">
          <Link2 size={13} className="text-slate-500" />
          <span className="truncate">{title}</span>
        </div>
        <span className="text-[11px] text-slate-600">{items.length}</span>
      </div>
      <select value="" onChange={(event) => event.target.value && onLink(event.target.value)} className="mb-2 h-8 w-full rounded border border-slate-800 bg-board-900 px-2 text-[11px] text-slate-400 outline-none">
        <option value="">{selectLabel}</option>
        {candidates.map((candidate) => (
          <option key={candidate.id} value={candidate.id}>{candidate.title}</option>
        ))}
      </select>
      <div className="space-y-1">
        {items.length ? items.map((item) => (
          <div key={item.id} className="grid grid-cols-[1fr_auto] gap-2 rounded border border-slate-800 bg-board-900/70 px-2 py-1">
            <div className="min-w-0">
              <div className="truncate text-[11px] text-slate-200">{item.title}</div>
              <div className="truncate text-[10px] uppercase text-slate-600">{item.meta}</div>
            </div>
            <button onClick={() => onUnlink(item.id)} className="text-slate-600 hover:text-danger-200" title="Unlink">
              <X size={13} />
            </button>
          </div>
        )) : <div className="rounded border border-dashed border-slate-800 p-2 text-[11px] text-slate-600">{empty}</div>}
      </div>
    </section>
  );
}

function NoteList({ title, notes, selectedNoteId, onSelect }: { title: string; notes: NoteListItem[]; selectedNoteId?: string; onSelect: (id: string) => void }) {
  return (
    <section className="mb-3">
      <div className="mb-2 text-[11px] uppercase text-slate-500">{title}</div>
      <div className="space-y-1">
        {notes.length ? notes.map((note) => (
          <button key={note.id} onClick={() => onSelect(note.id)} className={cn("w-full rounded border px-2 py-2 text-left text-xs", selectedNoteId === note.id ? "border-accent-400/30 bg-accent-400/10 text-accent-100" : "border-slate-800 bg-board-950/60 text-slate-300 hover:border-slate-700")}>
            <span className="block truncate font-medium">{note.title}</span>
            <span className="text-[10px] uppercase text-slate-600">{note.type} / {formatDate(note.updatedAt)}</span>
          </button>
        )) : <div className="rounded border border-dashed border-slate-800 p-2 text-xs text-slate-600">None yet</div>}
      </div>
    </section>
  );
}

function NoteMiniList({ notes, empty, onSelect }: { notes: NoteListItem[]; empty: string; onSelect: (id: string) => void }) {
  if (!notes.length) return <div className="rounded border border-dashed border-slate-800 p-3 text-xs text-slate-600">{empty}</div>;
  return (
    <div className="space-y-2">
      {notes.map((note) => (
        <button key={note.id} onClick={() => onSelect(note.id)} className="w-full rounded border border-slate-800 bg-board-950/70 px-3 py-2 text-left hover:border-slate-700">
          <div className="truncate text-sm text-slate-200">{note.title}</div>
          <div className="mt-1 text-[10px] uppercase text-slate-600">{note.category} / {formatDate(note.updatedAt)}</div>
        </button>
      ))}
    </div>
  );
}

function LinkedList({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="mb-3 rounded border border-slate-800 bg-board-950/50 p-2">
      <div className="mb-2 text-[11px] uppercase text-slate-500">{title}</div>
      {items.length ? items.map((item) => <div key={item} className="mb-1 rounded bg-board-900 px-2 py-1 text-[11px] text-slate-300">{item}</div>) : <div className="text-[11px] text-slate-600">No links</div>}
    </section>
  );
}

function MetadataPanel({ note }: { note: Note }) {
  return (
    <section className="mb-3 rounded border border-slate-800 bg-board-950/50 p-2">
      <div className="mb-2 text-[11px] uppercase text-slate-500">Metadata</div>
      <div className="space-y-1 text-[11px] text-slate-400">
        <div>Category: <span className="text-slate-200">{note.category}</span></div>
        {note.interfaceFacet && <div>Facet: <span className="text-slate-200">{note.interfaceFacet}</span></div>}
        <div>Type: <span className="text-slate-200">{note.type}</span></div>
        <div>Tags: <span className="text-slate-200">{note.tags.length ? note.tags.join(", ") : "None"}</span></div>
        <div>Created: <span className="text-slate-200">{formatDate(note.createdAt)}</span></div>
        <div>Updated: <span className="text-slate-200">{formatDate(note.updatedAt)}</span></div>
      </div>
    </section>
  );
}

function InsightCard({ label, value, tone = "cyan" }: { label: string; value: string | number; tone?: "cyan" | "amber" | "violet" | "green" }) {
  const toneClass = {
    cyan: "border-accent-400/20 bg-accent-400/10 text-accent-100",
    amber: "border-warning-300/20 bg-warning-300/10 text-warning-100",
    violet: "border-special-300/20 bg-special-300/10 text-special-100",
    green: "border-success-300/20 bg-success-300/10 text-success-100",
  }[tone];
  return (
    <div className={cn("rounded border p-3", toneClass)}>
      <div className="text-[11px] uppercase opacity-70">{label}</div>
      <div className="mt-1 text-2xl font-semibold">{value}</div>
    </div>
  );
}

function Panel({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded border border-slate-800 bg-board-900/70 p-3">
      <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-100">
        <span className="text-slate-400">{icon}</span>
        <span>{title}</span>
      </div>
      {children}
    </section>
  );
}

function AttentionRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between rounded border border-slate-800 bg-board-950/70 px-3 py-2 text-xs">
      <span className="text-slate-400">{label}</span>
      <span className={value ? "text-warning-200" : "text-success-200"}>{value}</span>
    </div>
  );
}

function filterNotes(notes: Note[], selectedCategory: NoteCategory, noteSearch: string, noteTypeFilter: CaptureType | "All") {
  const query = noteSearch.trim().toLowerCase();
  return notes.filter((note) => {
    const categoryMatch = noteBelongsToCategory(note, selectedCategory);
    const typeMatch = noteTypeFilter === "All" || note.type === noteTypeFilter;
    const searchMatch = !query || `${note.title} ${note.body} ${note.tags.join(" ")} ${note.interfaceFacet ?? ""}`.toLowerCase().includes(query);
    return categoryMatch && typeMatch && searchMatch;
  });
}

function noteBelongsToCategory(note: Pick<Note, "category">, category: NoteCategory) {
  if (category === "Frontend") {
    return note.category === "Frontend" || note.category === "Design Notes";
  }
  return note.category === category;
}

function parseTags(value: string) {
  return value.split(",").map((tag) => tag.trim()).filter(Boolean);
}

function linkedNodesFor(note: Note, nodes: WarMapNode[]) {
  return nodes.filter((node) => note.linkedNodeIds.includes(node.id) || node.linkedNoteIds.includes(note.id));
}

function linkedTasksFor(note: Note, tasks: Task[]) {
  return tasks.filter((task) => note.linkedTaskIds.includes(task.id) || task.linkedNoteIds.includes(note.id));
}

function linkedDecisionsFor(note: Note, decisions: Decision[]) {
  return decisions.filter((decision) => decision.linkedNoteIds.includes(note.id));
}

function isUnlinkedNote(note: Note, nodes: WarMapNode[], tasks: Task[], decisions: Decision[]) {
  return !linkedNodesFor(note, nodes).length && !linkedTasksFor(note, tasks).length && !linkedDecisionsFor(note, decisions).length;
}
