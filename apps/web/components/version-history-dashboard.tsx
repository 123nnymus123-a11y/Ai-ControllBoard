"use client";

import {
  AlertTriangle,
  Bot,
  CalendarClock,
  ChevronRight,
  Clock3,
  Download,
  FileJson,
  Filter,
  GitBranch,
  LayoutDashboard,
  Milestone,
  RotateCcw,
  Search,
  ShieldAlert,
  Save,
  UserRound,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ControlButton } from "@/components/control-button";
import {
  defaultHistoryViewState,
  eventKindFromLegacy,
  historyAnalytics,
  latestMilestoneTime,
  matchesHistoryScope,
  parseHistoryView,
  semanticChanges,
  serializeHistoryView,
  sourceForEvent,
  type HistoryViewState,
} from "@/lib/history-utils";
import { exportJsonFile } from "@/lib/storage-adapter";
import { useWarRoomStore } from "@/lib/store";
import {
  auditEventKinds,
  auditSources,
  historyMilestoneKinds,
  type ActivityEvent,
  type AuditEntityRef,
  type HistoryCheckpoint,
  type HistoryMilestoneKind,
} from "@/lib/types";
import { cn } from "@/lib/utils";

export function VersionHistoryDashboard() {
  const activities = useWarRoomStore((state) => state.activities);
  const checkpoints = useWarRoomStore((state) => state.historyCheckpoints);
  const recycleBin = useWarRoomStore((state) => state.recycleBin);
  const selectedCategory = useWarRoomStore((state) => state.selectedCategory);
  const historyContextCategory = useWarRoomStore((state) => state.historyContextCategory);
  const selectedNodeId = useWarRoomStore((state) => state.selectedNodeId);
  const selectedNoteId = useWarRoomStore((state) => state.selectedNoteId);
  const nodes = useWarRoomStore((state) => state.nodes);
  const notes = useWarRoomStore((state) => state.notes);
  const project = useWarRoomStore((state) => state.project);
  const createCheckpoint = useWarRoomStore((state) => state.createCheckpoint);
  const restoreCheckpoint = useWarRoomStore((state) => state.restoreCheckpoint);
  const restoreDeletedItem = useWarRoomStore((state) => state.restoreDeletedItem);
  const exportAuditLog = useWarRoomStore((state) => state.exportAuditLog);
  const setSelectedNote = useWarRoomStore((state) => state.setSelectedNote);
  const selectNode = useWarRoomStore((state) => state.selectNode);
  const setActiveWarMapView = useWarRoomStore((state) => state.setActiveWarMapView);
  const setActiveNotebookSurface = useWarRoomStore((state) => state.setActiveNotebookSurface);
  const openNotebookCategory = useWarRoomStore((state) => state.openNotebookCategory);
  const setExpandedPanel = useWarRoomStore((state) => state.setExpandedPanel);
  const setFullscreenPanel = useWarRoomStore((state) => state.setFullscreenPanel);

  const [view, setView] = useState<HistoryViewState>(defaultHistoryViewState);
  const [checkpointOpen, setCheckpointOpen] = useState(false);
  const [checkpointLabel, setCheckpointLabel] = useState("");
  const [milestone, setMilestone] = useState<HistoryMilestoneKind>("checkpoint");
  const [restoreTarget, setRestoreTarget] = useState<HistoryCheckpoint>();

  useEffect(() => {
    const parsed = parseHistoryView(window.location.search);
    setView({
      ...parsed,
      category: parsed.category ?? historyContextCategory,
    });
  }, [historyContextCategory]);

  useEffect(() => {
    const query = serializeHistoryView(view);
    const next = `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`;
    window.history.replaceState(null, "", next);
  }, [view]);

  const milestoneTime = latestMilestoneTime(checkpoints);
  const filtered = useMemo(() => {
    const now = Date.now();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const term = view.query.trim().toLowerCase();
    return activities.filter((event) => {
      const timestamp = Date.parse(event.timestamp);
      if (view.range === "today" && timestamp < today.getTime()) return false;
      if (view.range === "7d" && timestamp < now - 7 * 24 * 60 * 60 * 1000) return false;
      if (view.range === "milestone" && milestoneTime && timestamp < milestoneTime) return false;
      if (view.kind !== "All" && eventKindFromLegacy(event) !== view.kind) return false;
      if (view.source !== "All" && sourceForEvent(event) !== view.source) return false;
      if (
        !matchesHistoryScope(event, view.scope, {
          category: view.category ?? historyContextCategory ?? selectedCategory,
          nodeId: selectedNodeId,
          noteId: selectedNoteId,
        })
      ) {
        return false;
      }
      if (!term) return true;
      return [
        event.title,
        event.summary,
        event.description,
        ...(event.entities?.map((entity) => `${entity.label} ${entity.id}`) ?? []),
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });
  }, [
    activities,
    milestoneTime,
    selectedCategory,
    historyContextCategory,
    selectedNodeId,
    selectedNoteId,
    view,
  ]);

  const selectedEvent =
    activities.find((event) => event.id === view.event) ?? filtered[0];
  const analytics = useMemo(() => historyAnalytics(activities), [activities]);
  const grouped = useMemo(() => groupEvents(filtered), [filtered]);

  function patchView(patch: Partial<HistoryViewState>) {
    setView((current) => ({ ...current, ...patch }));
  }

  function openEntity(entity: AuditEntityRef) {
    if (entity.kind === "note") {
      setSelectedNote(entity.id);
      setExpandedPanel("notebook");
      return;
    }
    if (entity.kind === "node") {
      const node = nodes.find((item) => item.id === entity.id);
      if (node) setActiveWarMapView(node.viewId);
      selectNode(entity.id);
      setActiveNotebookSurface("WarMap");
      setFullscreenPanel("warmap");
      return;
    }
    if (entity.kind === "task") {
      setExpandedPanel("planning");
      return;
    }
    if (entity.kind === "decision") {
      openNotebookCategory("Decisions");
    }
  }

  async function downloadAudit(format: "json" | "csv") {
    const filename = `${slug(project.name)}-audit.${format}`;
    await exportJsonFile(filename, exportAuditLog(format));
  }

  function submitCheckpoint() {
    createCheckpoint(checkpointLabel, milestone);
    setCheckpointLabel("");
    setMilestone("checkpoint");
    setCheckpointOpen(false);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-board-950">
      <div className="border-b border-slate-800 bg-board-900/50 p-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] uppercase text-slate-500">Audit workspace</div>
            <div className="text-base font-semibold text-slate-100">Project state and recovery</div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Toggle
              active={view.grouping === "chronological"}
              onClick={() => patchView({ grouping: "chronological" })}
            >
              Chronological
            </Toggle>
            <Toggle
              active={view.grouping === "session"}
              onClick={() => patchView({ grouping: "session" })}
            >
              By session
            </Toggle>
            <Toggle
              active={view.range === "milestone"}
              onClick={() =>
                patchView({ range: view.range === "milestone" ? "all" : "milestone" })
              }
            >
              <Milestone size={13} /> Since last milestone
            </Toggle>
            <ControlButton variant="ghost" onClick={() => downloadAudit("csv")}>
              <Download size={14} /> CSV
            </ControlButton>
            <ControlButton variant="ghost" onClick={() => downloadAudit("json")}>
              <FileJson size={14} /> JSON
            </ControlButton>
            <ControlButton onClick={() => setCheckpointOpen(true)}>
              <Save size={14} /> Checkpoint
            </ControlButton>
          </div>
        </div>
      </div>

      <AnalyticsStrip analytics={analytics} />
      <HistoryFilters
        view={view}
        hasNode={Boolean(selectedNodeId)}
        hasNote={Boolean(selectedNoteId)}
        hasCategory={Boolean(view.category ?? historyContextCategory)}
        onChange={patchView}
      />

      <div className="grid min-h-0 flex-1 grid-cols-[minmax(520px,1fr)_380px] overflow-hidden max-xl:grid-cols-[minmax(0,1fr)_330px] max-lg:block max-lg:overflow-y-auto">
        <section className="min-h-0 overflow-y-auto border-r border-slate-800/80 p-3 max-lg:border-r-0">
          <DensityLane events={filtered} checkpoints={checkpoints} />
          {filtered.length ? (
            view.grouping === "session" ? (
              <div className="space-y-4">
                {grouped.map((group) => (
                  <section key={group.id}>
                    <div className="sticky top-0 z-10 mb-2 flex items-center gap-2 bg-board-950/95 py-2 text-[11px] uppercase text-slate-500 backdrop-blur">
                      <Clock3 size={13} />
                      {sessionHeading(group.events)}
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-400">
                        {group.events.length}
                      </span>
                    </div>
                    <Timeline
                      events={group.events}
                      selectedId={selectedEvent?.id}
                      checkpoints={checkpoints}
                      onSelect={(event) => patchView({ event: event.id })}
                      onOpenEntity={openEntity}
                      onRestoreItem={restoreDeletedItem}
                      onRestoreCheckpoint={setRestoreTarget}
                      recycleIds={new Set(recycleBin.map((item) => item.entityId))}
                    />
                  </section>
                ))}
              </div>
            ) : (
              <Timeline
                events={filtered}
                selectedId={selectedEvent?.id}
                checkpoints={checkpoints}
                onSelect={(event) => patchView({ event: event.id })}
                onOpenEntity={openEntity}
                onRestoreItem={restoreDeletedItem}
                onRestoreCheckpoint={setRestoreTarget}
                recycleIds={new Set(recycleBin.map((item) => item.entityId))}
              />
            )
          ) : (
            <EmptyHistory />
          )}
        </section>
        <DiffInspector
          event={selectedEvent}
          checkpoint={checkpoints.find((item) => item.id === selectedEvent?.checkpointId)}
          onClose={() => patchView({ event: undefined })}
          onOpenEntity={openEntity}
        />
      </div>

      {checkpointOpen && (
        <CheckpointDialog
          label={checkpointLabel}
          milestone={milestone}
          onLabelChange={setCheckpointLabel}
          onMilestoneChange={setMilestone}
          onClose={() => setCheckpointOpen(false)}
          onSubmit={submitCheckpoint}
        />
      )}
      {restoreTarget && (
        <RestoreDialog
          checkpoint={restoreTarget}
          currentCounts={{
            notes: notes.length,
            tasks: useWarRoomStore.getState().tasks.length,
            decisions: useWarRoomStore.getState().decisions.length,
            nodes: nodes.length,
          }}
          onClose={() => setRestoreTarget(undefined)}
          onRestore={() => {
            restoreCheckpoint(restoreTarget.id);
            setRestoreTarget(undefined);
          }}
        />
      )}
    </div>
  );
}

function AnalyticsStrip({ analytics }: { analytics: ReturnType<typeof historyAnalytics> }) {
  const max = Math.max(1, ...analytics.sevenDays);
  return (
    <section className="grid grid-cols-[repeat(4,minmax(110px,1fr))_minmax(210px,1.4fr)] gap-2 border-b border-slate-800/80 p-3 max-xl:grid-cols-3 max-md:grid-cols-2">
      <Metric label="Events today" value={analytics.eventsToday} />
      <Metric label="Entities changed" value={analytics.uniqueEntities} tone="cyan" />
      <Metric label="High impact" value={analytics.highImpact} tone="red" />
      <Metric label="Restores" value={analytics.restores} tone="violet" />
      <div className="rounded border border-slate-800 bg-board-900/70 p-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-[10px] uppercase text-slate-500">Last 7 days</div>
            <div className="mt-1 text-xs text-slate-300">
              Most changed: <span className="text-accent-200">{analytics.mostChangedArea}</span>
            </div>
          </div>
          <div className="flex h-8 items-end gap-1">
            {analytics.sevenDays.map((count, index) => (
              <span
                key={index}
                className="w-2 rounded-t bg-accent-300/70"
                style={{ height: `${Math.max(3, (count / max) * 30)}px` }}
                title={`${count} events`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Metric({
  label,
  value,
  tone = "slate",
}: {
  label: string;
  value: number;
  tone?: "slate" | "cyan" | "red" | "violet";
}) {
  const tones = {
    slate: "border-slate-800 bg-board-900/70 text-slate-100",
    cyan: "border-accent-400/20 bg-accent-400/10 text-accent-100",
    red: "border-danger-400/20 bg-danger-400/10 text-danger-100",
    violet: "border-special-400/20 bg-special-400/10 text-special-100",
  };
  return (
    <div className={cn("rounded border p-3", tones[tone])}>
      <div className="text-[10px] uppercase opacity-60">{label}</div>
      <div className="mt-1 text-xl font-semibold">{value}</div>
    </div>
  );
}

function HistoryFilters({
  view,
  hasNode,
  hasNote,
  hasCategory,
  onChange,
}: {
  view: HistoryViewState;
  hasNode: boolean;
  hasNote: boolean;
  hasCategory: boolean;
  onChange: (patch: Partial<HistoryViewState>) => void;
}) {
  return (
    <div className="grid grid-cols-[minmax(180px,1fr)_150px_150px_160px] gap-2 border-b border-slate-800/80 p-3 max-lg:grid-cols-2 max-sm:grid-cols-1">
      <label className="relative">
        <Search
          size={14}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-600"
        />
        <input
          value={view.query}
          onChange={(event) => onChange({ query: event.target.value })}
          placeholder="Search event, entity, or ID..."
          className="h-10 w-full rounded border border-slate-800 bg-board-900 pl-9 pr-3 text-xs text-slate-200 outline-none placeholder:text-slate-600 focus:border-accent-400/40"
        />
      </label>
      <Select
        value={view.kind}
        onChange={(value) => onChange({ kind: value as HistoryViewState["kind"] })}
        options={["All", ...auditEventKinds]}
      />
      <Select
        value={view.source}
        onChange={(value) => onChange({ source: value as HistoryViewState["source"] })}
        options={["All", ...auditSources]}
      />
      <select
        value={view.scope}
        onChange={(event) => onChange({ scope: event.target.value as HistoryViewState["scope"] })}
        className={selectClass}
      >
        <option value="all">All scopes</option>
        <option value="category" disabled={!hasCategory}>Only this category</option>
        <option value="node" disabled={!hasNode}>Selected node</option>
        <option value="note" disabled={!hasNote}>Selected note</option>
      </select>
      <div className="col-span-full flex flex-wrap items-center gap-1">
        <span className="mr-1 inline-flex items-center gap-1 text-[10px] uppercase text-slate-600">
          <Filter size={11} /> Range
        </span>
        {(["all", "today", "7d", "milestone"] as const).map((range) => (
          <Toggle key={range} active={view.range === range} onClick={() => onChange({ range })}>
            {range === "7d" ? "7 days" : range === "milestone" ? "Milestone" : titleCase(range)}
          </Toggle>
        ))}
      </div>
    </div>
  );
}

function DensityLane({
  events,
  checkpoints,
}: {
  events: ActivityEvent[];
  checkpoints: HistoryCheckpoint[];
}) {
  const buckets = Array.from({ length: 24 }, () => 0);
  events.forEach((event) => {
    const hour = new Date(event.timestamp).getHours();
    if (Number.isFinite(hour)) buckets[hour] += 1;
  });
  const max = Math.max(1, ...buckets);
  return (
    <div className="mb-3 rounded border border-slate-800 bg-board-900/55 p-3">
      <div className="mb-2 flex items-center justify-between text-[10px] uppercase text-slate-600">
        <span>Activity density</span>
        <span>{checkpoints.length} milestones</span>
      </div>
      <div className="flex h-7 items-end gap-1">
        {buckets.map((count, hour) => (
          <span
            key={hour}
            className={cn(
              "min-w-1 flex-1 rounded-t",
              count ? "bg-accent-300/65" : "bg-slate-800/70",
            )}
            style={{ height: `${Math.max(3, (count / max) * 26)}px` }}
            title={`${hour}:00 - ${count} events`}
          />
        ))}
      </div>
    </div>
  );
}

function Timeline({
  events,
  selectedId,
  checkpoints,
  onSelect,
  onOpenEntity,
  onRestoreItem,
  onRestoreCheckpoint,
  recycleIds,
}: {
  events: ActivityEvent[];
  selectedId?: string;
  checkpoints: HistoryCheckpoint[];
  onSelect: (event: ActivityEvent) => void;
  onOpenEntity: (entity: AuditEntityRef) => void;
  onRestoreItem: (eventId: string) => void;
  onRestoreCheckpoint: (checkpoint: HistoryCheckpoint) => void;
  recycleIds: Set<string>;
}) {
  return (
    <div className="relative space-y-2 pl-8 before:absolute before:bottom-3 before:left-[13px] before:top-3 before:w-px before:bg-slate-700/70">
      {events.map((event) => {
        const checkpoint = checkpoints.find((item) => item.eventId === event.id);
        const recoverable = event.entities?.some((entity) => recycleIds.has(entity.id));
        return (
          <article
            key={event.id}
            className={cn(
              "relative rounded border bg-board-900/70 p-3 transition",
              selectedId === event.id
                ? "border-accent-400/40 bg-accent-400/[0.06]"
                : "border-slate-800 hover:border-slate-700",
            )}
          >
            <span
              className={cn(
                "absolute -left-[27px] top-5 h-3 w-3 rounded-full border-2 border-board-950",
                checkpoint ? "bg-warning-300" : impactDot(event.impact),
              )}
            />
            <button onClick={() => onSelect(event)} className="w-full text-left">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <KindBadge event={event} />
                    <SourceBadge event={event} />
                    {(event.changeCount ?? 1) > 1 && (
                      <span className="rounded border border-slate-700 bg-board-950 px-2 py-0.5 text-[10px] uppercase text-slate-400">
                        {event.changeCount} changes grouped
                      </span>
                    )}
                    {checkpoint && (
                      <span className="rounded border border-warning-300/20 bg-warning-300/10 px-2 py-0.5 text-[10px] uppercase text-warning-100">
                        {checkpoint.milestone.replace("-", " ")}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 text-sm font-semibold text-slate-100">{event.title}</h3>
                  <p className="mt-1 text-xs leading-5 text-slate-400">
                    {event.summary ?? event.description}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-[11px] text-slate-400">{relativeTime(event.timestamp)}</div>
                  <div className="mt-1 text-[10px] text-slate-600">{exactTime(event.timestamp)}</div>
                </div>
              </div>
            </button>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/70 pt-2">
              <div className="flex flex-wrap gap-1">
                {event.entities?.map((entity) => (
                  <button
                    key={`${entity.kind}:${entity.id}`}
                    onClick={() => onOpenEntity(entity)}
                    className="rounded border border-slate-700 bg-board-950 px-2 py-1 text-[10px] text-slate-400 hover:border-accent-400/30 hover:text-accent-100"
                    title={entity.id}
                  >
                    {entity.kind} · {entity.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1">
                {event.impact === "High" && (
                  <span className="inline-flex items-center gap-1 text-[10px] text-danger-200">
                    <ShieldAlert size={12} /> High impact
                  </span>
                )}
                {recoverable && (
                  <button
                    onClick={() => onRestoreItem(event.id)}
                    className="rounded px-2 py-1 text-[10px] text-success-200 hover:bg-success-400/10"
                  >
                    Restore item
                  </button>
                )}
                {checkpoint && (
                  <button
                    onClick={() => onRestoreCheckpoint(checkpoint)}
                    className="rounded px-2 py-1 text-[10px] text-warning-200 hover:bg-warning-400/10"
                  >
                    Restore checkpoint
                  </button>
                )}
                <button
                  onClick={() => onSelect(event)}
                  className="inline-flex items-center gap-1 rounded px-2 py-1 text-[10px] text-accent-200 hover:bg-accent-400/10"
                >
                  Inspect <ChevronRight size={11} />
                </button>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function DiffInspector({
  event,
  checkpoint,
  onClose,
  onOpenEntity,
}: {
  event?: ActivityEvent;
  checkpoint?: HistoryCheckpoint;
  onClose: () => void;
  onOpenEntity: (entity: AuditEntityRef) => void;
}) {
  const changes = event ? semanticChanges(event) : [];
  return (
    <aside className="min-h-0 overflow-y-auto bg-board-900/45 p-3 max-lg:border-t max-lg:border-slate-800">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <div className="text-[10px] uppercase text-slate-500">State inspector</div>
          <div className="mt-1 text-sm font-semibold text-slate-100">
            {event?.title ?? "Select an event"}
          </div>
        </div>
        {event && (
          <button onClick={onClose} className="rounded p-1 text-slate-500 hover:bg-slate-800">
            <X size={15} />
          </button>
        )}
      </div>
      {!event ? (
        <div className="rounded border border-dashed border-slate-700 p-4 text-xs text-slate-500">
          Choose an event to inspect its exact payload and semantic changes.
        </div>
      ) : (
        <div className="space-y-3">
          <InspectorBlock title="Audit identity">
            <KeyValue label="Immutable ID" value={event.id} />
            <KeyValue label="Exact time" value={exactTime(event.timestamp, true)} />
            {(event.changeCount ?? 1) > 1 && (
              <>
                <KeyValue
                  label="Edit window"
                  value={`${exactTime(event.startedAt ?? event.timestamp)} - ${exactTime(event.timestamp)}`}
                />
                <KeyValue label="Changes" value={`${event.changeCount} updates grouped`} />
              </>
            )}
            <KeyValue label="Session" value={event.sessionId ?? "Legacy event"} />
            <KeyValue label="Source" value={sourceForEvent(event)} />
          </InspectorBlock>
          {checkpoint && (
            <InspectorBlock title="Checkpoint preview">
              <p className="text-xs leading-5 text-slate-400">
                Read-only state with {checkpoint.snapshot.notes.length} notes,{" "}
                {checkpoint.snapshot.tasks.length} tasks, {checkpoint.snapshot.decisions.length} decisions,
                and {checkpoint.snapshot.nodes.length} WarMap nodes.
              </p>
            </InspectorBlock>
          )}
          <InspectorBlock title="Linked context">
            <div className="flex flex-wrap gap-1">
              {event.entities?.length ? (
                event.entities.map((entity) => (
                  <button
                    key={`${entity.kind}:${entity.id}`}
                    onClick={() => onOpenEntity(entity)}
                    className="rounded border border-slate-700 px-2 py-1 text-[10px] text-accent-100 hover:bg-accent-400/10"
                  >
                    {entity.kind}: {entity.label}
                  </button>
                ))
              ) : (
                <span className="text-xs text-slate-600">No linked entities in this legacy event.</span>
              )}
            </div>
          </InspectorBlock>
          <InspectorBlock title="Semantic diff">
            {changes.length ? (
              <div className="space-y-2">
                {changes.map((change) => (
                  <div key={change.key} className="rounded border border-slate-800 bg-board-950/80 p-2">
                    <div className="mb-2 text-[10px] uppercase text-slate-500">{change.key}</div>
                    {isLongText(change.before) || isLongText(change.after) ? (
                      <div className="grid grid-cols-2 gap-2">
                        <DiffValue tone="before" value={change.before} />
                        <DiffValue tone="after" value={change.after} />
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-xs">
                        <DiffValue tone="before" value={change.before} />
                        <ChevronRight size={12} className="shrink-0 text-slate-600" />
                        <DiffValue tone="after" value={change.after} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs leading-5 text-slate-500">
                This event predates structured payload capture or records a marker without field changes.
              </p>
            )}
          </InspectorBlock>
        </div>
      )}
    </aside>
  );
}

function CheckpointDialog({
  label,
  milestone,
  onLabelChange,
  onMilestoneChange,
  onClose,
  onSubmit,
}: {
  label: string;
  milestone: HistoryMilestoneKind;
  onLabelChange: (value: string) => void;
  onMilestoneChange: (value: HistoryMilestoneKind) => void;
  onClose: () => void;
  onSubmit: () => void;
}) {
  return (
    <Modal title="Create project checkpoint" icon={<Save size={17} />} onClose={onClose}>
      <p className="mb-4 text-xs leading-5 text-slate-400">
        Save a restorable snapshot of notes, tasks, decisions, WarMap, and workspace layout.
      </p>
      <label className="mb-3 block">
        <span className="mb-1 block text-[10px] uppercase text-slate-500">Label</span>
        <input
          autoFocus
          value={label}
          onChange={(event) => onLabelChange(event.target.value)}
          placeholder="Planning review complete"
          className={inputClass}
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-[10px] uppercase text-slate-500">Milestone type</span>
        <select
          value={milestone}
          onChange={(event) => onMilestoneChange(event.target.value as HistoryMilestoneKind)}
          className={cn(selectClass, "w-full")}
        >
          {historyMilestoneKinds.map((kind) => (
            <option key={kind} value={kind}>{titleCase(kind.replace("-", " "))}</option>
          ))}
        </select>
      </label>
      <div className="mt-5 flex justify-end gap-2">
        <ControlButton variant="ghost" onClick={onClose}>Cancel</ControlButton>
        <ControlButton onClick={onSubmit}>Create checkpoint</ControlButton>
      </div>
    </Modal>
  );
}

function RestoreDialog({
  checkpoint,
  currentCounts,
  onClose,
  onRestore,
}: {
  checkpoint: HistoryCheckpoint;
  currentCounts: { notes: number; tasks: number; decisions: number; nodes: number };
  onClose: () => void;
  onRestore: () => void;
}) {
  const target = checkpoint.snapshot;
  return (
    <Modal title="Restore full checkpoint?" icon={<AlertTriangle size={17} />} onClose={onClose}>
      <div className="rounded border border-danger-400/20 bg-danger-400/10 p-3 text-xs leading-5 text-danger-100">
        This replaces the current core project state. A pre-restore checkpoint is created automatically,
        so the restore can be undone from this timeline.
      </div>
      <div className="my-4 grid grid-cols-4 gap-2">
        <CountDelta label="Notes" before={currentCounts.notes} after={target.notes.length} />
        <CountDelta label="Tasks" before={currentCounts.tasks} after={target.tasks.length} />
        <CountDelta label="Decisions" before={currentCounts.decisions} after={target.decisions.length} />
        <CountDelta label="Nodes" before={currentCounts.nodes} after={target.nodes.length} />
      </div>
      <p className="text-xs text-slate-400">
        Restore destination: <span className="text-slate-100">{checkpoint.label}</span>
      </p>
      <div className="mt-5 flex justify-end gap-2">
        <ControlButton variant="ghost" onClick={onClose}>Cancel</ControlButton>
        <button
          onClick={onRestore}
          className="inline-flex h-9 items-center gap-2 rounded border border-danger-400/30 bg-danger-400/10 px-3 text-xs font-medium text-danger-100 hover:bg-danger-400/20"
        >
          <RotateCcw size={14} /> Restore checkpoint
        </button>
      </div>
    </Modal>
  );
}

function Modal({
  title,
  icon,
  children,
  onClose,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
      <div className="w-[520px] max-w-full rounded border border-slate-700 bg-board-950 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <span className="text-accent-200">{icon}</span> {title}
          </div>
          <button onClick={onClose} className="rounded p-1 text-slate-500 hover:bg-slate-800">
            <X size={16} />
          </button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  );
}

function KindBadge({ event }: { event: ActivityEvent }) {
  const kind = eventKindFromLegacy(event);
  const colors: Record<string, string> = {
    Note: "border-accent-300/20 bg-accent-300/10 text-accent-100",
    Task: "border-success-300/20 bg-success-300/10 text-success-100",
    Decision: "border-warning-300/20 bg-warning-300/10 text-warning-100",
    WarMap: "border-special-300/20 bg-special-300/10 text-special-100",
    Layout: "border-accent-300/20 bg-accent-300/10 text-accent-100",
    "Import/Export": "border-slate-600 bg-slate-800 text-slate-200",
  };
  return <span className={cn("rounded border px-2 py-0.5 text-[10px] uppercase", colors[kind])}>{kind}</span>;
}

function SourceBadge({ event }: { event: ActivityEvent }) {
  const source = sourceForEvent(event);
  const icons = {
    Manual: <UserRound size={11} />,
    System: <LayoutDashboard size={11} />,
    Sync: <GitBranch size={11} />,
    AI: <Bot size={11} />,
  };
  return (
    <span className="inline-flex items-center gap-1 rounded border border-slate-700 px-2 py-0.5 text-[10px] uppercase text-slate-400">
      {icons[source]} {source}
    </span>
  );
}

function Toggle({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "inline-flex h-8 items-center gap-1 rounded border px-2 text-[11px] transition",
        active
          ? "border-accent-400/30 bg-accent-400/10 text-accent-100"
          : "border-slate-800 bg-board-950/70 text-slate-500 hover:border-slate-700 hover:text-slate-200",
      )}
    >
      {children}
    </button>
  );
}

function Select({
  value,
  options,
  onChange,
}: {
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
}) {
  return (
    <select value={value} onChange={(event) => onChange(event.target.value)} className={selectClass}>
      {options.map((option) => <option key={option}>{option}</option>)}
    </select>
  );
}

function InspectorBlock({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded border border-slate-800 bg-board-950/65 p-3">
      <div className="mb-3 text-[10px] uppercase text-slate-500">{title}</div>
      {children}
    </section>
  );
}

function KeyValue({ label, value }: { label: string; value: string }) {
  return (
    <div className="mb-2 grid grid-cols-[82px_1fr] gap-2 text-[11px] last:mb-0">
      <span className="text-slate-600">{label}</span>
      <span className="break-all text-slate-300">{value}</span>
    </div>
  );
}

function DiffValue({ tone, value }: { tone: "before" | "after"; value: unknown }) {
  return (
    <div
      className={cn(
        "min-w-0 flex-1 whitespace-pre-wrap break-words rounded px-2 py-1.5 text-[11px]",
        tone === "before" ? "bg-danger-400/10 text-danger-100" : "bg-success-400/10 text-success-100",
      )}
    >
      {displayValue(value)}
    </div>
  );
}

function CountDelta({ label, before, after }: { label: string; before: number; after: number }) {
  return (
    <div className="rounded border border-slate-800 bg-board-900 p-2 text-center">
      <div className="text-[9px] uppercase text-slate-600">{label}</div>
      <div className="mt-1 text-xs text-slate-300">{before} → {after}</div>
    </div>
  );
}

function EmptyHistory() {
  return (
    <div className="flex min-h-[280px] flex-col items-center justify-center rounded border border-dashed border-slate-700/70 text-center">
      <CalendarClock size={28} className="mb-3 text-slate-600" />
      <div className="text-sm font-semibold text-slate-300">No events in this view</div>
      <div className="mt-1 max-w-sm text-xs leading-5 text-slate-600">
        Change the filters or create a checkpoint to establish the first milestone.
      </div>
    </div>
  );
}

function groupEvents(events: ActivityEvent[]) {
  const groups = new Map<string, ActivityEvent[]>();
  events.forEach((event) => {
    const id = event.sessionId ?? `legacy_${event.id}`;
    groups.set(id, [...(groups.get(id) ?? []), event]);
  });
  return [...groups.entries()].map(([id, items]) => ({ id, events: items }));
}

function sessionHeading(events: ActivityEvent[]) {
  const times = events.map((event) => new Date(event.timestamp)).sort((a, b) => a.getTime() - b.getTime());
  const first = times[0];
  const last = times[times.length - 1];
  if (!first || !last) return "Unknown session";
  const today = new Date();
  const day =
    first.toDateString() === today.toDateString()
      ? "Today"
      : first.toLocaleDateString("en", { month: "short", day: "2-digit" });
  return `${day} ${shortTime(first)}-${shortTime(last)}`;
}

function relativeTime(value: string) {
  const delta = Date.now() - Date.parse(value);
  if (!Number.isFinite(delta)) return "Unknown";
  const minutes = Math.round(delta / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
}

function exactTime(value: string, long = false) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Unknown";
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "2-digit",
    year: long ? "numeric" : undefined,
    hour: "2-digit",
    minute: "2-digit",
    second: long ? "2-digit" : undefined,
  }).format(date);
}

function shortTime(date: Date) {
  return new Intl.DateTimeFormat("en", { hour: "2-digit", minute: "2-digit" }).format(date);
}

function impactDot(impact?: string) {
  if (impact === "High") return "bg-danger-300";
  if (impact === "Medium") return "bg-warning-300";
  return "bg-accent-300";
}

function displayValue(value: unknown) {
  if (value === undefined) return "Not set";
  if (value === null) return "None";
  if (typeof value === "string") return value || "Empty";
  return JSON.stringify(value, null, 2);
}

function isLongText(value: unknown) {
  return typeof value === "string" && value.length > 44;
}

function titleCase(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function slug(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "project";
}

const selectClass =
  "h-10 min-w-0 rounded border border-slate-800 bg-board-900 px-2 text-xs text-slate-300 outline-none focus:border-accent-400/40";
const inputClass =
  "h-10 w-full rounded border border-slate-800 bg-board-900 px-3 text-xs text-slate-200 outline-none placeholder:text-slate-600 focus:border-accent-400/40";
