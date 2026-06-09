import type {
  ActivityEvent,
  AuditEntityKind,
  AuditEventKind,
  AuditSource,
  CoreHistorySnapshot,
  HistoryCheckpoint,
  WarRoomDocument,
} from "./types";

export type HistoryGrouping = "chronological" | "session";
export type HistoryRange = "all" | "today" | "7d" | "milestone";
export type HistoryScope = "all" | "category" | "node" | "note";

export type HistoryViewState = {
  event?: string;
  category?: string;
  grouping: HistoryGrouping;
  range: HistoryRange;
  kind: AuditEventKind | "All";
  source: AuditSource | "All";
  scope: HistoryScope;
  query: string;
};

export const defaultHistoryViewState: HistoryViewState = {
  grouping: "chronological",
  range: "all",
  kind: "All",
  source: "All",
  scope: "all",
  query: "",
};

export function coreSnapshot(document: WarRoomDocument): CoreHistorySnapshot {
  return structuredClone({
    project: document.project,
    notes: document.notes,
    nodes: document.nodes,
    edges: document.edges,
    tasks: document.tasks,
    decisions: document.decisions,
    layout: document.layout,
  });
}

export function eventKindFromLegacy(event: ActivityEvent): AuditEventKind {
  if (event.eventKind) return event.eventKind;
  if (event.type === "Notes" || event.type === "Research") return "Note";
  if (event.type === "Tasks" || event.type === "Bugs") return "Task";
  if (event.type === "Decisions") return "Decision";
  if (event.type === "WarMap changes") return "WarMap";
  if (event.type === "Versions" && /layout|panel/i.test(`${event.title} ${event.description}`)) {
    return "Layout";
  }
  return "Import/Export";
}

export function sourceForEvent(event: ActivityEvent): AuditSource {
  return event.source ?? "Manual";
}

export function sessionIdFor(timestamp: string, previous?: ActivityEvent) {
  const time = Date.parse(timestamp);
  const previousTime = previous ? Date.parse(previous.timestamp) : Number.NaN;
  if (
    previous?.sessionId &&
    Number.isFinite(time) &&
    Number.isFinite(previousTime) &&
    Math.abs(time - previousTime) <= 30 * 60 * 1000
  ) {
    return previous.sessionId;
  }
  const bucket = Number.isFinite(time) ? Math.floor(time / (30 * 60 * 1000)) : Date.now();
  return `session_${bucket.toString(36)}`;
}

export function semanticChanges(event: ActivityEvent) {
  const before = event.before ?? {};
  const after = event.after ?? {};
  const keys = Array.from(new Set([...Object.keys(before), ...Object.keys(after)]));
  return keys
    .filter((key) => JSON.stringify(before[key]) !== JSON.stringify(after[key]))
    .map((key) => ({ key, before: before[key], after: after[key] }));
}

export function historyAnalytics(events: ActivityEvent[], now = new Date()) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const today = events.filter((event) => Date.parse(event.timestamp) >= start.getTime());
  const entities = new Set(events.flatMap((event) => event.entities?.map((entity) => `${entity.kind}:${entity.id}`) ?? []));
  const counts = new Map<AuditEventKind, number>();
  events.forEach((event) => {
    const kind = eventKindFromLegacy(event);
    counts.set(kind, (counts.get(kind) ?? 0) + 1);
  });
  const mostChangedArea = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "None";
  const sevenDays = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(now);
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - (6 - index));
    const next = new Date(day);
    next.setDate(next.getDate() + 1);
    return events.filter((event) => {
      const value = Date.parse(event.timestamp);
      return value >= day.getTime() && value < next.getTime();
    }).length;
  });
  return {
    eventsToday: today.length,
    uniqueEntities: entities.size,
    highImpact: events.filter((event) => event.impact === "High").length,
    restores: events.filter((event) => Boolean(event.restoreOfEventId) || /restore/i.test(event.title)).length,
    mostChangedArea,
    sevenDays,
  };
}

export function latestMilestoneTime(checkpoints: HistoryCheckpoint[]) {
  return checkpoints.reduce((latest, checkpoint) => {
    const time = Date.parse(checkpoint.createdAt);
    return Number.isFinite(time) ? Math.max(latest, time) : latest;
  }, 0);
}

export function matchesHistoryScope(
  event: ActivityEvent,
  scope: HistoryScope,
  context: { category?: string; nodeId?: string; noteId?: string },
) {
  if (scope === "all") return true;
  if (scope === "category") return Boolean(context.category && event.category === context.category);
  const targetKind: AuditEntityKind = scope === "node" ? "node" : "note";
  const targetId = scope === "node" ? context.nodeId : context.noteId;
  return Boolean(targetId && event.entities?.some((entity) => entity.kind === targetKind && entity.id === targetId));
}

export function parseHistoryView(search: string): HistoryViewState {
  const params = new URLSearchParams(search);
  const grouping = params.get("historyGroup");
  const range = params.get("historyRange");
  const kind = params.get("historyKind");
  const source = params.get("historySource");
  const scope = params.get("historyScope");
  return {
    event: params.get("historyEvent") || undefined,
    category: params.get("historyCategory") || undefined,
    grouping: grouping === "session" ? "session" : "chronological",
    range: range === "today" || range === "7d" || range === "milestone" ? range : "all",
    kind: kind === "Note" || kind === "Task" || kind === "Decision" || kind === "WarMap" || kind === "Layout" || kind === "Import/Export" ? kind : "All",
    source: source === "Manual" || source === "System" || source === "Sync" || source === "AI" ? source : "All",
    scope: scope === "category" || scope === "node" || scope === "note" ? scope : "all",
    query: params.get("historyQuery") ?? "",
  };
}

export function serializeHistoryView(state: HistoryViewState) {
  const params = new URLSearchParams();
  if (state.event) params.set("historyEvent", state.event);
  if (state.category) params.set("historyCategory", state.category);
  if (state.grouping !== "chronological") params.set("historyGroup", state.grouping);
  if (state.range !== "all") params.set("historyRange", state.range);
  if (state.kind !== "All") params.set("historyKind", state.kind);
  if (state.source !== "All") params.set("historySource", state.source);
  if (state.scope !== "all") params.set("historyScope", state.scope);
  if (state.query) params.set("historyQuery", state.query);
  return params.toString();
}

function csvCell(value: unknown) {
  const text = typeof value === "string" ? value : JSON.stringify(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

export function auditCsv(events: ActivityEvent[]) {
  const header = ["id", "timestamp", "kind", "source", "impact", "title", "summary", "entities", "before", "after"];
  const rows = events.map((event) => [
    event.id,
    event.timestamp,
    eventKindFromLegacy(event),
    sourceForEvent(event),
    event.impact ?? "Low",
    event.title,
    event.summary ?? event.description,
    event.entities ?? [],
    event.before ?? {},
    event.after ?? {},
  ]);
  return [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\n");
}
