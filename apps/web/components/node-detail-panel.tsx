"use client";

import { Maximize2, PanelRight, PanelTop, X, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { nodeIcons, nodeIconThemes, type NodeIconName } from "@/components/icons";
import { ControlButton } from "@/components/control-button";
import { nodeShapes, nodeStatusOptions, type NodeStatus, type WarMapNode } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";
import { useWarRoomStore } from "@/lib/store";

type Props = {
  variant?: "float" | "dock" | "fullscreen";
};

export function NodeDetailPanel({ variant = "float" }: Props) {
  const selectedNodeId = useWarRoomStore((state) => state.selectedNodeId);
  const selectedNodeIds = useWarRoomStore((state) => state.selectedNodeIds);
  const nodes = useWarRoomStore((state) => state.nodes);
  const notes = useWarRoomStore((state) => state.notes);
  const tasks = useWarRoomStore((state) => state.tasks);
  const decisions = useWarRoomStore((state) => state.decisions);
  const updateNode = useWarRoomStore((state) => state.updateNode);
  const setNodeParent = useWarRoomStore((state) => state.setNodeParent);
  const deleteNode = useWarRoomStore((state) => state.deleteNode);
  const selectNode = useWarRoomStore((state) => state.selectNode);
  const addTask = useWarRoomStore((state) => state.addTask);
  const addNote = useWarRoomStore((state) => state.addNote);
  const addDecision = useWarRoomStore((state) => state.addDecision);
  const addNode = useWarRoomStore((state) => state.addNode);
  const setFullscreenPanel = useWarRoomStore((state) => state.setFullscreenPanel);
  const setNodeDetailMode = useWarRoomStore((state) => state.setNodeDetailMode);
  const node = nodes.find((item) => item.id === selectedNodeId);
  const [showSymbolList, setShowSymbolList] = useState(false);
  const themedIcons = useMemo(
    () =>
      nodeIconThemes.map((group) => ({
        theme: group.theme,
        icons: group.icons.filter((item) => item.name in nodeIcons),
      })),
    [],
  );
  const iconLabelByName = useMemo(
    () =>
      Object.fromEntries(
        themedIcons.flatMap((group) =>
          group.icons.map((item) => [item.name, item.label]),
        ),
      ) as Record<string, string>,
    [themedIcons],
  );

  if (!node) {
    if (variant === "fullscreen" || variant === "dock") {
      return (
        <aside className="flex h-full min-h-0 flex-col border-l border-slate-800/80 bg-board-900">
          <div className="border-b border-slate-800 p-3">
            <div className="text-[11px] uppercase text-slate-500">Node detail</div>
            <div className="text-sm font-semibold text-slate-100">No node selected</div>
          </div>
          <div className="flex min-h-0 flex-1 items-center justify-center p-4 text-sm text-slate-500">Select a WarMap node to inspect it.</div>
        </aside>
      );
    }
    return null;
  }

  const linkedNotes = notes.filter((note) => node.linkedNoteIds.includes(note.id) || note.linkedNodeIds.includes(node.id));
  const linkedTasks = tasks.filter((task) => node.linkedTaskIds.includes(task.id) || task.linkedNodeId === node.id);
  const linkedDecisions = decisions.filter((decision) => node.linkedDecisionIds.includes(decision.id) || decision.linkedNodeId === node.id);
  const viewNodes = nodes.filter((candidate) => candidate.viewId === node.viewId);
  const selectedNodes = viewNodes.filter((candidate) => selectedNodeIds.includes(candidate.id));
  const effectiveSelectedNodes = selectedNodes.length ? selectedNodes : [node];
  const isMultiSelection = effectiveSelectedNodes.length > 1;
  const primaryNode = effectiveSelectedNodes[0] ?? node;
  const related = viewNodes.filter((candidate) => candidate.id !== node.id).slice(0, 4);
  const childNodes = viewNodes.filter((candidate) => candidate.parentNodeId === node.id);
  const statusValue = primaryNode.status === "Blocked" ? "Has problems" : primaryNode.status === "Complete" ? "Completed" : primaryNode.status;
  const blockedParentIds = collectDescendantIds(viewNodes, node.id);
  const parentCandidates = viewNodes.filter(
    (candidate) => candidate.id !== node.id && !blockedParentIds.has(candidate.id),
  );
  const updateSelectedNodes = (patchFactory: (candidate: WarMapNode) => Partial<WarMapNode>) => {
    effectiveSelectedNodes.forEach((candidate) => updateNode(candidate.id, patchFactory(candidate)));
  };
  const closeNodeDetail = () => {
    selectNode(undefined);
    if (variant === "fullscreen") setFullscreenPanel(undefined);
  };

  return (
    <aside
      className={cn(
        "min-h-0 overflow-hidden border-slate-700 bg-board-950/98 shadow-2xl",
        variant === "float" && "absolute right-4 top-28 z-20 w-[360px] max-w-[calc(100%-2rem)] rounded border",
        variant === "dock" && "relative flex h-full max-h-full flex-col border-l shadow-none",
        variant === "fullscreen" && "flex h-full max-h-full flex-col border"
      )}
    >
      <div className="flex items-center justify-between border-b border-slate-800 p-3">
        <div className="min-w-0">
          <div className="text-[11px] uppercase text-slate-500">Node detail</div>
          {isMultiSelection ? (
            <div className="truncate text-base font-semibold text-slate-100">{effectiveSelectedNodes.length} nodes selected</div>
          ) : (
            <input value={node.title} onChange={(event) => updateNode(node.id, { title: event.target.value })} className="w-full bg-transparent text-base font-semibold text-slate-100 outline-none" />
          )}
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => setNodeDetailMode(variant === "dock" ? "float" : "dock")} className="rounded p-1 text-slate-500 hover:bg-board-800 hover:text-slate-100" title={variant === "dock" ? "Float panel" : "Dock panel"}>
            {variant === "dock" ? <PanelTop size={16} /> : <PanelRight size={16} />}
          </button>
          <button onClick={() => setFullscreenPanel(variant === "fullscreen" ? undefined : "nodeDetail")} className="rounded p-1 text-slate-500 hover:bg-board-800 hover:text-slate-100" title={variant === "fullscreen" ? "Exit fullscreen" : "Fullscreen node detail"}>
            <Maximize2 size={16} />
          </button>
          <button onClick={closeNodeDetail} className="rounded p-1 text-slate-500 hover:bg-board-800 hover:text-slate-100" title="Close node detail">
            <X size={17} />
          </button>
        </div>
      </div>
      <div className={cn("min-h-0 overflow-y-auto overscroll-contain p-3", variant === "float" ? "max-h-[calc(100vh-220px)]" : "h-full flex-1")}>
        {isMultiSelection ? (
          <section className="mb-3 rounded border border-slate-800 bg-board-900/70 p-2">
            <div className="text-[11px] uppercase text-slate-500">Bulk edit mode</div>
            <div className="mt-1 text-xs text-slate-300">
              Multiple nodes are selected. Node-specific content like notes, comments, linked tasks, and decisions is hidden.
            </div>
            <div className="mt-1 text-[11px] text-slate-500">Available options: status, category, color, shape, width, and height.</div>
          </section>
        ) : (
          <textarea value={node.description} onChange={(event) => updateNode(node.id, { description: event.target.value })} rows={3} className="mb-3 w-full resize-none rounded border border-slate-800 bg-board-900 p-2 text-xs text-slate-300 outline-none" />
        )}
        <div className="mb-3 grid grid-cols-2 gap-2">
          <select value={statusValue} onChange={(event) => updateSelectedNodes(() => ({ status: event.target.value as NodeStatus }))} className="h-8 rounded border border-slate-800 bg-board-900 px-2 text-xs text-slate-300 outline-none">
            {nodeStatusOptions.map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
          <input value={primaryNode.category} onChange={(event) => updateSelectedNodes(() => ({ category: event.target.value }))} className="h-8 rounded border border-slate-800 bg-board-900 px-2 text-xs text-slate-300 outline-none" />
        </div>
        <div className="mb-3 grid grid-cols-2 gap-2">
          <input value={primaryNode.color} onChange={(event) => updateSelectedNodes(() => ({ color: event.target.value }))} className="h-10 rounded border border-slate-800 bg-board-900 px-3 text-sm text-slate-300 outline-none" />
          {!isMultiSelection && (
            <button
              type="button"
              onClick={() => setShowSymbolList((value) => !value)}
              className="flex h-10 items-center justify-between rounded border border-slate-800 bg-board-900 px-3 text-sm text-slate-300 outline-none hover:border-slate-600"
            >
              <span className="truncate">{iconLabelByName[node.icon] ?? node.icon}</span>
              <span className="text-xs text-slate-500">{showSymbolList ? "Hide" : "Select"}</span>
            </button>
          )}
        </div>

        {!isMultiSelection && showSymbolList && (
          <section className="mb-3 rounded border border-slate-800 bg-board-900/60 p-2">
            <div className="mb-2 flex items-center justify-between">
              <div className="text-[11px] uppercase text-slate-500">Symbol list</div>
              <button
                onClick={() => setShowSymbolList(false)}
                className="rounded border border-slate-700 px-2 py-1 text-[11px] text-slate-400 hover:border-slate-500 hover:text-slate-200"
              >
                Hide
              </button>
            </div>
            <div className="space-y-3">
              {themedIcons.map((group) => (
                <div key={group.theme}>
                  <div className="mb-2 text-[11px] uppercase text-slate-500">{group.theme}</div>
                  <div className="grid grid-cols-2 gap-2">
                    {group.icons.map((item) => {
                      const iconName = item.name as NodeIconName;
                      const Icon = nodeIcons[iconName];
                      const active = node.icon === iconName;
                      return (
                        <button
                          key={iconName}
                          onClick={() =>
                            updateNode(node.id, {
                              icon: iconName,
                              category: item.label,
                            })
                          }
                          className={cn(
                            "flex h-10 items-center gap-2 rounded border px-2 text-left text-xs",
                            active ? "border-accent-400/40 bg-accent-400/10 text-accent-100" : "border-slate-800 bg-board-950 text-slate-300 hover:border-slate-600"
                          )}
                        >
                          <Icon size={14} />
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="mb-3 grid grid-cols-2 gap-2">
          <select value={primaryNode.shape} onChange={(event) => updateSelectedNodes(() => ({ shape: event.target.value as typeof node.shape }))} className="h-10 rounded border border-slate-800 bg-board-900 px-3 text-sm text-slate-300 outline-none">
            {nodeShapes.map((shape) => (
              <option key={shape} value={shape}>{shape}</option>
            ))}
          </select>
          <div className="rounded border border-slate-800 bg-board-900 px-3 py-2">
            <div className="mb-2 flex items-center justify-between text-[11px] uppercase text-slate-500">
              <span>Node size</span>
              <button
                type="button"
                onClick={() => updateSelectedNodes(() => ({ size: { width: 1, height: 1 } }))}
                className="rounded border border-slate-700 px-1.5 py-0.5 text-[10px] text-slate-400 hover:border-slate-500 hover:text-slate-200"
              >
                Reset
              </button>
            </div>
            <div className="mb-1 text-[10px] uppercase text-slate-500">Width: {primaryNode.size.width.toFixed(1)}x</div>
            <input
              type="range"
              min={0.8}
              max={1.8}
              step={0.1}
              value={primaryNode.size.width}
              onChange={(event) =>
                updateSelectedNodes((candidate) => ({
                  size: {
                    width: Number(event.target.value),
                    height: candidate.size.height,
                  },
                }))
              }
              className="mb-2 w-full accent-accent-400"
            />
            <div className="mb-1 text-[10px] uppercase text-slate-500">Height: {primaryNode.size.height.toFixed(1)}x</div>
            <input
              type="range"
              min={0.8}
              max={1.8}
              step={0.1}
              value={primaryNode.size.height}
              onChange={(event) =>
                updateSelectedNodes((candidate) => ({
                  size: {
                    width: candidate.size.width,
                    height: Number(event.target.value),
                  },
                }))
              }
              className="w-full accent-accent-400"
            />
          </div>
        </div>

        {!isMultiSelection && (
        <section className="mb-3 rounded border border-slate-800 bg-board-900/60 p-2">
          <div className="mb-2 text-[11px] uppercase text-slate-500">Grouping (Russian doll)</div>
          <div className="grid grid-cols-1 gap-2">
            <select
              value={node.parentNodeId ?? ""}
              onChange={(event) => setNodeParent(node.id, event.target.value || undefined)}
              className="h-10 rounded border border-slate-800 bg-board-950 px-3 text-sm text-slate-300 outline-none"
            >
              <option value="">Top level (no parent)</option>
              {parentCandidates.map((candidate) => (
                <option key={candidate.id} value={candidate.id}>{candidate.title}</option>
              ))}
            </select>
            <ControlButton
              variant="ghost"
              onClick={() =>
                addNode({
                  title: `${node.title} detail`,
                  viewId: node.viewId,
                  parentNodeId: node.id,
                  category: node.category,
                  color: node.color,
                  icon: node.icon,
                })
              }
            >
              Add detail child node
            </ControlButton>
            {childNodes.length > 0 && (
              <div className="rounded border border-slate-800 bg-board-950 p-2">
                <div className="mb-2 text-[11px] uppercase text-slate-500">Child nodes</div>
                <div className="space-y-1">
                  {childNodes.map((child) => (
                    <div key={child.id} className="flex items-center justify-between gap-2 rounded border border-slate-800 px-2 py-1 text-xs text-slate-300">
                      <span className="truncate">{child.title}</span>
                      <button
                        type="button"
                        onClick={() => deleteNode(child.id)}
                        className="rounded border border-danger-500/40 px-2 py-0.5 text-[11px] text-danger-200 hover:bg-danger-500/15"
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
        )}
        {!isMultiSelection && <textarea value={node.comments} onChange={(event) => updateNode(node.id, { comments: event.target.value })} rows={3} placeholder="Manual comments" className="mb-3 w-full resize-none rounded border border-slate-800 bg-board-900 p-2 text-xs text-slate-300 outline-none placeholder:text-slate-600" />}

        {!isMultiSelection && <DetailList title="Linked notes" items={linkedNotes.map((note) => ({ id: note.id, label: note.title }))} empty="No linked notes" />}
        {!isMultiSelection && <DetailList title="Linked tasks" items={linkedTasks.map((task) => ({ id: task.id, label: `${task.title} / ${task.status}` }))} empty="No linked tasks" />}
        {!isMultiSelection && <DetailList title="Linked decisions" items={linkedDecisions.map((decision) => ({ id: decision.id, label: `${decision.title} / ${decision.status}` }))} empty="No linked decisions" />}
        {!isMultiSelection && <DetailList title="Related nodes" items={related.map((item) => ({ id: item.id, label: item.title }))} empty="No related nodes" />}

        {!isMultiSelection && <div className="mt-3 grid grid-cols-3 gap-2">
          <ControlButton variant="ghost" onClick={() => addNote({ title: `${node.title} note`, body: "", category: "Original Idea", linkedNodeIds: [node.id] })}>
            Note
          </ControlButton>
          <ControlButton variant="ghost" onClick={() => addTask({ title: `${node.title} task`, linkedNodeId: node.id })}>
            Task
          </ControlButton>
          <ControlButton variant="ghost" onClick={() => addDecision({ title: `${node.title} decision`, linkedNodeId: node.id })}>
            Decision
          </ControlButton>
        </div>}
        {!isMultiSelection && <div className="mt-3 flex items-center justify-between text-[11px] text-slate-600">
          <span>Updated {formatDate(node.updatedAt)}</span>
          <button onClick={() => { deleteNode(node.id); selectNode(undefined); }} className="inline-flex items-center gap-1 text-danger-300 hover:text-danger-100">
            <Trash2 size={13} /> Delete
          </button>
        </div>}
      </div>
    </aside>
  );
}

function collectDescendantIds(nodes: { id: string; parentNodeId?: string }[], rootId: string) {
  const descendants = new Set<string>();
  const queue = [rootId];
  while (queue.length) {
    const current = queue.shift();
    if (!current) continue;
    for (const node of nodes) {
      if (node.parentNodeId === current && !descendants.has(node.id)) {
        descendants.add(node.id);
        queue.push(node.id);
      }
    }
  }
  return descendants;
}

function DetailList({ title, items, empty }: { title: string; items: { id: string; label: string }[]; empty: string }) {
  return (
    <section className="mb-3 rounded border border-slate-800 bg-board-900/60 p-2">
      <div className="mb-2 text-[11px] uppercase text-slate-500">{title}</div>
      {items.length ? (
        <div className="space-y-1">
          {items.map((item) => (
            <div key={item.id} className="rounded bg-board-950 px-2 py-1 text-[11px] text-slate-300">{item.label}</div>
          ))}
        </div>
      ) : (
        <div className="text-[11px] text-slate-600">{empty}</div>
      )}
    </section>
  );
}
