"use client";

import { Keyboard, Maximize2, Minimize2, PanelLeftOpen, RotateCcw } from "lucide-react";
import { type PointerEvent, useEffect, useMemo, useState } from "react";
import { ActivityFeed } from "@/components/activity-feed";
import { HydrateWarRoom } from "@/components/hydrate-warroom";
import { NodeDetailPanel } from "@/components/node-detail-panel";
import { PlanningRoles } from "@/components/planning-roles";
import { ProjectNotebook } from "@/components/project-notebook";
import { StartMenu } from "@/components/start-menu";
import { TopCommandBar } from "@/components/top-command-bar";
import { WarMapCanvas } from "@/components/warmap-canvas";
import { ControlButton } from "@/components/control-button";
import { workspacePanelIds, type PanelId } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useWarRoomStore } from "@/lib/store";

const panelNames: Record<PanelId, string> = {
  notebook: "Notebook",
  warmap: "WarMap",
  planning: "Planning",
  activity: "Timeline",
  nodeDetail: "Node Detail"
};

export function DashboardShell() {
  return (
    <HydrateWarRoom>
      <DashboardWorkspace />
    </HydrateWarRoom>
  );
}

function DashboardWorkspace() {
  const startMenuOpen = useWarRoomStore((state) => state.startMenuOpen);
  const layout = useWarRoomStore((state) => state.layout);
  const notes = useWarRoomStore((state) => state.notes);
  const selectedNodeId = useWarRoomStore((state) => state.selectedNodeId);
  const resizePanel = useWarRoomStore((state) => state.resizePanel);
  const restorePanel = useWarRoomStore((state) => state.restorePanel);
  const resetLayout = useWarRoomStore((state) => state.resetLayout);
  const [helpOpen, setHelpOpen] = useState(false);
  const [helpTab, setHelpTab] = useState<"shortcuts" | "commands">("shortcuts");

  function openHelp(tab: "shortcuts" | "commands") {
    setHelpTab(tab);
    setHelpOpen(true);
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (target) {
        const isEditable =
          target.isContentEditable ||
          target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT";
        if (isEditable) return;
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setHelpTab("commands");
        setHelpOpen((open) => !open);
        return;
      }

      if (event.key === "Escape") {
        setHelpOpen(false);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const hidden = layout.hiddenPanelIds.filter((panelId) => panelId !== "nodeDetail");
  const nodeDetailMode = layout.nodeDetailMode === "hidden" ? "float" : layout.nodeDetailMode;
  const fullscreenPanel = layout.fullscreenPanelId;
  const showNotebook = !hidden.includes("notebook");
  const showPlanning = !hidden.includes("planning");
  const showActivity = !hidden.includes("activity");
  const showWarMap = !hidden.includes("warmap");
  const showNodeDetail = Boolean(selectedNodeId);
  const dockNodeDetail = showNodeDetail && nodeDetailMode === "dock";

  const columns = useMemo(() => {
    const next: string[] = [];
    if (showNotebook) next.push(`${layout.panels.notebook.size}px`, "6px");
    next.push("minmax(0, 1fr)");
    if (showPlanning) next.push("6px", `${layout.panels.planning.size}px`);
    if (dockNodeDetail) next.push("6px", `${layout.panels.nodeDetail.size}px`);
    return next.join(" ");
  }, [dockNodeDetail, layout.panels.nodeDetail.size, layout.panels.notebook.size, layout.panels.planning.size, showNotebook, showPlanning]);

  if (startMenuOpen) {
    return <StartMenu />;
  }

  if (fullscreenPanel) {
    return (
      <div className="h-screen overflow-hidden bg-board-950 text-slate-100">
        <WorkspaceToolbar openHelp={openHelp} fullscreenPanel={fullscreenPanel} hidden={hidden} />
        <div className="h-[calc(100vh-56px)] min-h-0 p-3">
          <FullscreenPanel panelId={fullscreenPanel} />
        </div>
        {helpOpen && <HelpSurface activeTab={helpTab} setActiveTab={setHelpTab} onClose={() => setHelpOpen(false)} />}
      </div>
    );
  }

  return (
    <div className={cn("grid h-screen overflow-hidden bg-board-950 text-slate-100", showActivity ? "" : "grid-rows-[104px_56px_1fr]")} style={showActivity ? { gridTemplateRows: `104px 56px minmax(0,1fr) 6px ${layout.panels.activity.size}px` } : undefined}>
      <TopCommandBar />
      <WorkspaceToolbar openHelp={openHelp} hidden={hidden} />
      <div className="relative grid min-h-0" style={{ gridTemplateColumns: columns }}>
        {showNotebook && <ProjectNotebook />}
        {showNotebook && <ResizeHandle orientation="vertical" onResize={(delta) => resizePanel("notebook", layout.panels.notebook.size + delta)} />}
        <main className="relative min-w-0">
          {showWarMap ? <WarMapCanvas /> : <EmptyPanel panelId="warmap" restorePanel={restorePanel} />}
          {showNodeDetail && nodeDetailMode === "float" && <NodeDetailPanel variant="float" />}
        </main>
        {showPlanning && <ResizeHandle orientation="vertical" onResize={(delta) => resizePanel("planning", layout.panels.planning.size - delta)} />}
        {showPlanning && <PlanningRoles />}
        {dockNodeDetail && <ResizeHandle orientation="vertical" onResize={(delta) => resizePanel("nodeDetail", layout.panels.nodeDetail.size - delta)} />}
        {dockNodeDetail && <NodeDetailPanel variant="dock" />}
      </div>
      {showActivity && <ResizeHandle orientation="horizontal" onResize={(delta) => resizePanel("activity", layout.panels.activity.size - delta)} />}
      {showActivity && <ActivityFeed />}
      {helpOpen && <HelpSurface activeTab={helpTab} setActiveTab={setHelpTab} onClose={() => setHelpOpen(false)} />}
      {notes.length === 0 && hidden.length > 0 && (
        <button onClick={resetLayout} className="absolute bottom-3 left-3 rounded border border-slate-700 bg-board-900 px-3 py-2 text-xs text-slate-300 shadow-2xl">
          Reset workspace layout
        </button>
      )}
    </div>
  );
}

function WorkspaceToolbar({
  openHelp,
  hidden,
  fullscreenPanel
}: {
  openHelp: (tab: "shortcuts" | "commands") => void;
  hidden: PanelId[];
  fullscreenPanel?: PanelId;
}) {
  const restorePanel = useWarRoomStore((state) => state.restorePanel);
  const hidePanel = useWarRoomStore((state) => state.hidePanel);
  const setFullscreenPanel = useWarRoomStore((state) => state.setFullscreenPanel);
  const resetLayout = useWarRoomStore((state) => state.resetLayout);

  function togglePanel(panelId: PanelId) {
    if (hidden.includes(panelId)) restorePanel(panelId);
    else hidePanel(panelId);
  }

  return (
    <div className="flex h-[56px] items-center justify-between border-b border-slate-800/80 bg-board-900 px-3">
      <div className="flex items-center gap-2">
        <ControlButton variant="ghost" onClick={() => openHelp("shortcuts")} title="Open shortcuts and commands">
          <Keyboard size={14} /> Shortcuts
        </ControlButton>
        <details className="relative">
          <summary className="inline-flex h-10 cursor-pointer list-none items-center gap-2 rounded border border-slate-700/80 bg-slate-950/30 px-4 text-sm font-medium text-slate-300 hover:border-slate-500 hover:text-white">
            <PanelLeftOpen size={14} /> Panels
          </summary>
          <div className="absolute left-0 top-9 z-40 w-52 rounded border border-slate-700 bg-board-950 p-2 shadow-2xl">
            {workspacePanelIds.map((panelId) => (
              <button key={panelId} onClick={() => togglePanel(panelId)} className="flex w-full items-center justify-between rounded px-2 py-2 text-left text-xs text-slate-300 hover:bg-board-800">
                <span>{panelNames[panelId]}</span>
                <span className={hidden.includes(panelId) ? "text-amber-300" : "text-slate-600"}>{hidden.includes(panelId) ? "Hidden" : "Shown"}</span>
              </button>
            ))}
          </div>
        </details>
        <ControlButton variant="ghost" onClick={resetLayout}>
          <RotateCcw size={14} /> Reset layout
        </ControlButton>
      </div>
      <div className="flex items-center gap-2 text-xs text-slate-500">
        {fullscreenPanel ? (
          <ControlButton onClick={() => setFullscreenPanel(undefined)}>
            <Minimize2 size={14} /> Exit {panelNames[fullscreenPanel]}
          </ControlButton>
        ) : (
          <>
            <span className="hidden sm:inline">{hidden.length ? `${hidden.length} panels hidden` : "All panels available"}</span>
            <Maximize2 size={14} />
          </>
        )}
      </div>
    </div>
  );
}

function FullscreenPanel({ panelId }: { panelId: PanelId }) {
  if (panelId === "notebook") return <ProjectNotebook mode="expanded" />;
  if (panelId === "planning") return <PlanningRoles mode="expanded" />;
  if (panelId === "activity") return <ActivityFeed mode="fullscreen" />;
  if (panelId === "nodeDetail") return <NodeDetailPanel variant="fullscreen" />;
  return <WarMapCanvas />;
}

function ResizeHandle({ orientation, onResize }: { orientation: "vertical" | "horizontal"; onResize: (delta: number) => void }) {
  function startResize(event: PointerEvent<HTMLDivElement>) {
    event.preventDefault();
    const startX = event.clientX;
    const startY = event.clientY;
    const onMove = (moveEvent: globalThis.PointerEvent) => {
      onResize(orientation === "vertical" ? moveEvent.clientX - startX : moveEvent.clientY - startY);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  return <div onPointerDown={startResize} className={cn("bg-board-950 transition hover:bg-cyan-400/30", orientation === "vertical" ? "cursor-col-resize border-x border-slate-800/80" : "cursor-row-resize border-y border-slate-800/80")} />;
}

function EmptyPanel({ panelId, restorePanel }: { panelId: PanelId; restorePanel: (panelId: PanelId) => void }) {
  return (
    <div className="flex h-full min-h-0 flex-col items-center justify-center gap-3 bg-board-950 p-6 text-center">
      <div className="text-sm font-semibold text-slate-200">{panelNames[panelId]} is hidden</div>
      <div className="max-w-sm text-xs text-slate-500">Restore it from the workspace toolbar, or use this quick action.</div>
      <ControlButton onClick={() => restorePanel(panelId)}>Restore {panelNames[panelId]}</ControlButton>
    </div>
  );
}

const shortcuts = [
  { keys: "Ctrl/Cmd + K", where: "Workspace", action: "Open commands" },
  { keys: "Right-click drag", where: "WarMap Overview", action: "Lasso-select nodes" },
  { keys: "Ctrl/Cmd + C", where: "WarMap Overview", action: "Copy selected nodes" },
  { keys: "Ctrl/Cmd + V", where: "WarMap Overview", action: "Paste copied nodes" },
  { keys: "Ctrl/Cmd + Z", where: "WarMap Overview", action: "Undo map change" },
  { keys: "Ctrl/Cmd + Y", where: "WarMap Overview", action: "Redo map change" },
  { keys: "Esc", where: "Help", action: "Close open overlay" },
];

function HelpSurface({
  activeTab,
  setActiveTab,
  onClose,
}: {
  activeTab: "shortcuts" | "commands";
  setActiveTab: (tab: "shortcuts" | "commands") => void;
  onClose: () => void;
}) {
  const addNote = useWarRoomStore((state) => state.addNote);
  const addTask = useWarRoomStore((state) => state.addTask);
  const addNode = useWarRoomStore((state) => state.addNode);
  const restorePanel = useWarRoomStore((state) => state.restorePanel);
  const setExpandedPanel = useWarRoomStore((state) => state.setExpandedPanel);
  const selectedCategory = useWarRoomStore((state) => state.selectedCategory);

  const commands: { label: string; description: string; action: () => void }[] = [
    { label: "Add note", description: "Create a blank note in the active category", action: () => addNote({ title: "New note", body: "", category: selectedCategory }) },
    { label: "Add task", description: "Create a backlog task", action: () => addTask({ title: "New task", status: "Backlog" }) },
    { label: "Add WarMap node", description: "Place a new node on the canvas", action: addNode },
    { label: "Open Notebook focus", description: "Expand notebook into a full workspace", action: () => setExpandedPanel("notebook") },
    { label: "Open Planning focus", description: "Expand planning control into workstream mode", action: () => setExpandedPanel("planning") },
    { label: "Show all panels", description: "Bring every hidden workspace panel back", action: () => workspacePanelIds.forEach((panelId) => restorePanel(panelId)) }
  ];

  function run(action: () => void) {
    action();
    onClose();
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center bg-black/45 pt-24 backdrop-blur-sm">
      <div className="w-[520px] max-w-[calc(100vw-32px)] rounded border border-slate-700 bg-board-950 p-2 shadow-2xl">
        <div className="border-b border-slate-800 px-3 py-2">
          <div className="text-[11px] uppercase text-slate-500">Workspace help</div>
          <div className="mt-2 flex gap-1">
            {(["shortcuts", "commands"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={cn(
                  "h-8 rounded border px-3 text-xs capitalize",
                  activeTab === tab
                    ? "border-cyan-400/35 bg-cyan-400/10 text-cyan-100"
                    : "border-slate-800 bg-board-950/70 text-slate-400 hover:border-slate-600 hover:text-slate-100",
                )}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
        {activeTab === "shortcuts" ? (
          <div className="py-2">
            {shortcuts.map((shortcut) => (
              <div key={`${shortcut.keys}-${shortcut.action}`} className="grid grid-cols-[120px_120px_1fr] gap-3 rounded px-3 py-2 text-xs text-slate-300 max-sm:grid-cols-1">
                <kbd className="rounded border border-slate-700 bg-board-900 px-2 py-1 text-slate-100">{shortcut.keys}</kbd>
                <span className="text-slate-500">{shortcut.where}</span>
                <span>{shortcut.action}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-2">
            {commands.map((command) => (
              <button key={command.label} onClick={() => run(command.action)} className="w-full rounded px-3 py-2 text-left hover:bg-board-800">
                <span className="block text-sm text-slate-100">{command.label}</span>
                <span className="text-xs text-slate-500">{command.description}</span>
              </button>
            ))}
          </div>
        )}
        <button onClick={onClose} className="w-full rounded border border-slate-800 py-2 text-xs text-slate-400 hover:text-slate-100">Close</button>
      </div>
    </div>
  );
}
