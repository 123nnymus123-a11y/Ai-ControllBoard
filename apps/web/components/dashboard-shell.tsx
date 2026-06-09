"use client";

import { Keyboard, Maximize2, Minimize2, PanelLeftOpen, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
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
import { exportJsonFile } from "@/lib/storage-adapter";
import { useWarRoomStore } from "@/lib/store";
import { commandCatalog, itemsForGroup, shortcutCatalog, shortcutGroups, type CommandId } from "@/lib/shortcut-catalog";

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

      if ((event.ctrlKey || event.metaKey) && (event.key === "/" || event.key === "?")) {
        event.preventDefault();
        setHelpTab("shortcuts");
        setHelpOpen(true);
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
    if (showNotebook) {
      next.push(`minmax(220px, min(${layout.panels.notebook.size}px, 28vw))`, "6px");
    }
    next.push("minmax(0, 1fr)");
    if (showPlanning) {
      next.push("6px", `minmax(220px, min(${layout.panels.planning.size}px, 28vw))`);
    }
    if (dockNodeDetail) {
      next.push("6px", `minmax(260px, min(${layout.panels.nodeDetail.size}px, 32vw))`);
    }
    return next.join(" ");
  }, [dockNodeDetail, layout.panels.nodeDetail.size, layout.panels.notebook.size, layout.panels.planning.size, showNotebook, showPlanning]);

  if (startMenuOpen) {
    return <StartMenu />;
  }

  if (fullscreenPanel) {
    return (
      <div className="grid h-screen grid-rows-[auto_minmax(0,1fr)] overflow-hidden bg-board-950 text-slate-100">
        <WorkspaceToolbar openHelp={openHelp} fullscreenPanel={fullscreenPanel} hidden={hidden} />
        <div className="min-h-0 p-3">
          <FullscreenPanel panelId={fullscreenPanel} />
        </div>
        {helpOpen && <HelpSurface activeTab={helpTab} setActiveTab={setHelpTab} onClose={() => setHelpOpen(false)} />}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "grid h-screen overflow-hidden bg-board-950 text-slate-100",
        showActivity ? "" : "grid-rows-[auto_auto_minmax(0,1fr)]",
      )}
      style={
        showActivity
          ? { gridTemplateRows: `auto auto minmax(0,1fr) 6px ${layout.panels.activity.size}px` }
          : undefined
      }
    >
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
    <div className="flex min-h-[56px] flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-board-900 px-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <ControlButton variant="ghost" onClick={() => openHelp("shortcuts")} title="Open shortcuts and commands">
          <Keyboard size={14} /> Shortcuts
        </ControlButton>
        <details className="relative">
          <summary className="inline-flex h-10 cursor-pointer list-none items-center gap-2 rounded border border-slate-700/80 bg-slate-950/30 px-4 text-sm font-medium text-slate-300 hover:border-slate-500 hover:text-slate-100">
            <PanelLeftOpen size={14} /> Panels
          </summary>
          <div className="absolute left-0 top-9 z-40 w-52 rounded border border-slate-700 bg-board-950 p-2 shadow-2xl">
            {workspacePanelIds.map((panelId) => (
              <button key={panelId} onClick={() => togglePanel(panelId)} className="flex w-full items-center justify-between rounded px-2 py-2 text-left text-xs text-slate-300 hover:bg-board-800">
                <span>{panelNames[panelId]}</span>
                <span className={hidden.includes(panelId) ? "text-warning-300" : "text-slate-600"}>{hidden.includes(panelId) ? "Hidden" : "Shown"}</span>
              </button>
            ))}
          </div>
        </details>
        <ControlButton variant="ghost" onClick={resetLayout}>
          <RotateCcw size={14} /> Reset layout
        </ControlButton>
      </div>
      <div className="ml-auto flex items-center gap-2 text-xs text-slate-500">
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

  return <div onPointerDown={startResize} className={cn("bg-board-950 transition hover:bg-accent-400/30", orientation === "vertical" ? "cursor-col-resize border-x border-slate-800/80" : "cursor-row-resize border-y border-slate-800/80")} />;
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

function HelpSurface({
  activeTab,
  setActiveTab,
  onClose,
}: {
  activeTab: "shortcuts" | "commands";
  setActiveTab: (tab: "shortcuts" | "commands") => void;
  onClose: () => void;
}) {
  const router = useRouter();
  const project = useWarRoomStore((state) => state.project);
  const addNote = useWarRoomStore((state) => state.addNote);
  const addTask = useWarRoomStore((state) => state.addTask);
  const addDecision = useWarRoomStore((state) => state.addDecision);
  const addNode = useWarRoomStore((state) => state.addNode);
  const restorePanel = useWarRoomStore((state) => state.restorePanel);
  const setExpandedPanel = useWarRoomStore((state) => state.setExpandedPanel);
  const setFullscreenPanel = useWarRoomStore((state) => state.setFullscreenPanel);
  const resetLayout = useWarRoomStore((state) => state.resetLayout);
  const exportDocument = useWarRoomStore((state) => state.exportDocument);
  const selectedCategory = useWarRoomStore((state) => state.selectedCategory);

  function actionFor(commandId: CommandId) {
    return async () => {
      if (commandId === "add-note") {
        addNote({ title: "New note", body: "", category: selectedCategory });
        return;
      }
      if (commandId === "add-task") {
        addTask({ title: "New task", status: "Backlog" });
        return;
      }
      if (commandId === "add-decision") {
        addDecision({ title: "New decision", summary: "", reason: "", alternatives: "" });
        return;
      }
      if (commandId === "add-warmap-node") {
        addNode();
        return;
      }
      if (commandId === "fit-warmap") {
        window.dispatchEvent(new CustomEvent("dev-warroom:warmap-fit"));
        return;
      }
      if (commandId === "toggle-snap") {
        window.dispatchEvent(new CustomEvent("dev-warroom:warmap-toggle-snap"));
        return;
      }
      if (commandId === "open-notebook-focus") {
        setExpandedPanel("notebook");
        return;
      }
      if (commandId === "open-planning-focus") {
        setExpandedPanel("planning");
        return;
      }
      if (commandId === "open-warmap-fullscreen") {
        setFullscreenPanel("warmap");
        return;
      }
      if (commandId === "open-timeline-fullscreen") {
        setFullscreenPanel("activity");
        return;
      }
      if (commandId === "show-all-panels") {
        workspacePanelIds.forEach((panelId) => restorePanel(panelId));
        return;
      }
      if (commandId === "reset-layout") {
        resetLayout();
        return;
      }
      if (commandId === "open-shortcuts-docs") {
        router.push("/shortcuts");
        return;
      }
      if (commandId === "export-json") {
        const filename = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "dev-warroom"}.json`;
        await exportJsonFile(filename, exportDocument());
      }
    };
  }

  async function run(action: () => Promise<void>) {
    await action();
    onClose();
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-black/45 p-4 pt-16 backdrop-blur-sm sm:pt-24">
      <div className="w-[520px] max-w-full rounded border border-slate-700 bg-board-950 p-2 shadow-2xl">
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
                    ? "border-accent-400/35 bg-accent-400/10 text-accent-100"
                    : "border-slate-800 bg-board-950/70 text-slate-400 hover:border-slate-600 hover:text-slate-100",
                )}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
        {activeTab === "shortcuts" ? (
          <div className="max-h-[60vh] overflow-y-auto py-2">
            {shortcutGroups.map((group) => {
              const shortcuts = itemsForGroup(shortcutCatalog, group);
              if (!shortcuts.length) return null;
              return (
                <section key={group} className="px-1 py-1">
                  <div className="px-2 py-1 text-[10px] uppercase text-slate-600">{group}</div>
                  {shortcuts.map((shortcut) => (
                    <div key={`${shortcut.group}-${shortcut.keys}-${shortcut.action}`} className="grid grid-cols-[132px_128px_1fr] gap-3 rounded px-2 py-2 text-xs text-slate-300 max-sm:grid-cols-1">
                      <kbd className="w-fit rounded border border-slate-700 bg-board-900 px-2 py-1 text-slate-100">{shortcut.keys}</kbd>
                      <span className="text-slate-500">{shortcut.where}</span>
                      <span>{shortcut.action}</span>
                    </div>
                  ))}
                </section>
              );
            })}
          </div>
        ) : (
          <div className="max-h-[60vh] overflow-y-auto py-2">
            {shortcutGroups.map((group) => {
              const commands = itemsForGroup(commandCatalog, group);
              if (!commands.length) return null;
              return (
                <section key={group} className="px-1 py-1">
                  <div className="px-2 py-1 text-[10px] uppercase text-slate-600">{group}</div>
                  {commands.map((command) => (
                    <button key={command.id} onClick={() => run(actionFor(command.id))} className="w-full rounded px-3 py-2 text-left hover:bg-board-800">
                      <span className="block text-sm text-slate-100">{command.label}</span>
                      <span className="text-xs text-slate-500">{command.description}</span>
                    </button>
                  ))}
                </section>
              );
            })}
          </div>
        )}
        <button onClick={onClose} className="w-full rounded border border-slate-800 py-2 text-xs text-slate-400 hover:text-slate-100">Close</button>
      </div>
    </div>
  );
}
