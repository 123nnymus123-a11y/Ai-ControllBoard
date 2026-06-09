import assert from "node:assert/strict";
import test from "node:test";
import {
  auditCsv,
  eventKindFromLegacy,
  historyAnalytics,
  parseHistoryView,
  semanticChanges,
  serializeHistoryView,
  sessionIdFor,
} from "./history-utils";
import { starterDocument } from "./starter-data";
import { documentSchema } from "./schemas";
import { useWarRoomStore } from "./store";
import type { ActivityEvent, WarRoomDocument } from "./types";

function resetStore(document: WarRoomDocument = structuredClone(starterDocument)) {
  useWarRoomStore.setState({
    ...document,
    currentProjectId: undefined,
    selectedNoteId: undefined,
    selectedNodeId: undefined,
    storageNotice: undefined,
  });
}

function event(patch: Partial<ActivityEvent> = {}): ActivityEvent {
  return {
    id: "event_1",
    type: "Tasks",
    title: "Moved task",
    description: "In Progress",
    timestamp: "2026-06-08T12:00:00.000Z",
    ...patch,
  };
}

test("legacy documents receive checkpoint and recycle-bin defaults", () => {
  const legacy = structuredClone(starterDocument) as Partial<WarRoomDocument>;
  delete legacy.historyCheckpoints;
  delete legacy.recycleBin;
  const parsed = documentSchema.parse(legacy);

  assert.deepEqual(parsed.historyCheckpoints, []);
  assert.deepEqual(parsed.recycleBin, []);
});

test("legacy events map into the richer taxonomy", () => {
  assert.equal(eventKindFromLegacy(event({ type: "Tasks" })), "Task");
  assert.equal(eventKindFromLegacy(event({ type: "WarMap changes" })), "WarMap");
  assert.equal(
    eventKindFromLegacy(event({ type: "Versions", title: "Updated layout" })),
    "Layout",
  );
});

test("sessions continue within thirty minutes and split after inactivity", () => {
  const previous = event({
    sessionId: "session_existing",
    timestamp: "2026-06-08T12:00:00.000Z",
  });

  assert.equal(
    sessionIdFor("2026-06-08T12:29:00.000Z", previous),
    "session_existing",
  );
  assert.notEqual(
    sessionIdFor("2026-06-08T12:31:00.000Z", previous),
    "session_existing",
  );
});

test("semantic changes compare structured before and after values", () => {
  const changes = semanticChanges(
    event({
      before: { status: "Backlog", priority: "Medium" },
      after: { status: "In Progress", priority: "Medium" },
    }),
  );

  assert.deepEqual(changes, [
    { key: "status", before: "Backlog", after: "In Progress" },
  ]);
});

test("audit CSV escapes quotes and includes deterministic columns", () => {
  const csv = auditCsv([
    event({
      title: 'Renamed "critical" task',
      entities: [{ kind: "task", id: "task_1", label: "Critical task" }],
    }),
  ]);

  assert.match(csv, /^"id","timestamp","kind","source","impact"/);
  assert.match(csv, /Renamed ""critical"" task/);
  assert.match(csv, /task_1/);
});

test("history URL state round-trips supported values", () => {
  const serialized = serializeHistoryView({
    event: "event_1",
    category: "Backend",
    grouping: "session",
    range: "milestone",
    kind: "WarMap",
    source: "System",
    scope: "node",
    query: "deployment",
  });
  const parsed = parseHistoryView(`?${serialized}`);

  assert.equal(parsed.event, "event_1");
  assert.equal(parsed.category, "Backend");
  assert.equal(parsed.grouping, "session");
  assert.equal(parsed.range, "milestone");
  assert.equal(parsed.kind, "WarMap");
  assert.equal(parsed.source, "System");
  assert.equal(parsed.scope, "node");
  assert.equal(parsed.query, "deployment");
});

test("analytics count impact, restores, entities, and changed area", () => {
  const now = new Date("2026-06-08T18:00:00.000Z");
  const analytics = historyAnalytics(
    [
      event({
        eventKind: "Task",
        impact: "High",
        entities: [{ kind: "task", id: "task_1", label: "Task" }],
      }),
      event({
        id: "event_2",
        eventKind: "Task",
        title: "Restored task",
        restoreOfEventId: "event_1",
        entities: [{ kind: "task", id: "task_1", label: "Task" }],
      }),
    ],
    now,
  );

  assert.equal(analytics.eventsToday, 2);
  assert.equal(analytics.uniqueEntities, 1);
  assert.equal(analytics.highImpact, 1);
  assert.equal(analytics.restores, 1);
  assert.equal(analytics.mostChangedArea, "Task");
});

test("store captures semantic task changes", () => {
  resetStore();
  useWarRoomStore.getState().addTask({ title: "Ship history", status: "Backlog" });
  const task = useWarRoomStore.getState().tasks[0];
  useWarRoomStore.getState().moveTask(task.id, { status: "In Progress" });
  const latest = useWarRoomStore.getState().activities[0];

  assert.equal(latest.eventKind, "Task");
  assert.equal(latest.before?.status, "Backlog");
  assert.equal(latest.after?.status, "In Progress");
  assert.match(latest.summary ?? "", /Backlog -> In Progress/);
});

test("continuous note typing becomes one edit event with the complete diff", () => {
  resetStore();
  const id = useWarRoomStore.getState().addNote({
    title: "Draft",
    body: "",
    category: "Original Idea",
  });
  useWarRoomStore.getState().updateNote(id, { body: "H" });
  const editEventId = useWarRoomStore.getState().activities[0]?.id;
  useWarRoomStore.getState().updateNote(id, { body: "He" });
  useWarRoomStore.getState().updateNote(id, { body: "Hello" });

  const state = useWarRoomStore.getState();
  const editEvents = state.activities.filter(
    (item) => item.coalesceKey === `note:${id}:edit`,
  );

  assert.equal(editEvents.length, 1);
  assert.equal(editEvents[0]?.id, editEventId);
  assert.equal(editEvents[0]?.before?.body, "");
  assert.equal(editEvents[0]?.after?.body, "Hello");
  assert.equal(editEvents[0]?.changeCount, 3);
  assert.equal(state.notes.find((note) => note.id === id)?.body, "Hello");
});

test("discrete actions are not folded into an edit event", () => {
  resetStore();
  const id = useWarRoomStore.getState().addNote({
    title: "Draft",
    body: "",
    category: "Original Idea",
  });
  useWarRoomStore.getState().updateNote(id, { body: "Edited" });
  useWarRoomStore.getState().deleteNote(id);

  const [deleted, edited] = useWarRoomStore.getState().activities;
  assert.equal(deleted.title, "Deleted note");
  assert.equal(edited.title, "Edited note");
  assert.notEqual(deleted.id, edited.id);
});

test("checkpoint restore preserves audit history and creates an undo checkpoint", () => {
  resetStore();
  useWarRoomStore.getState().addNote({
    title: "Baseline",
    body: "Before",
    category: "Original Idea",
  });
  const checkpointId = useWarRoomStore
    .getState()
    .createCheckpoint("Baseline state", "release");
  useWarRoomStore.getState().addNote({
    title: "Later",
    body: "After",
    category: "Original Idea",
  });
  const historyLength = useWarRoomStore.getState().activities.length;

  useWarRoomStore.getState().restoreCheckpoint(checkpointId);
  const state = useWarRoomStore.getState();

  assert.equal(state.notes.some((note) => note.title === "Later"), false);
  assert.ok(state.activities.length > historyLength);
  assert.match(state.activities[0]?.title ?? "", /Restored checkpoint/);
  assert.match(state.historyCheckpoints[0]?.label ?? "", /Before restore/);
});

test("checkpoint retention keeps the newest twenty snapshots", () => {
  resetStore();
  for (let index = 0; index < 22; index += 1) {
    useWarRoomStore.getState().createCheckpoint(`Checkpoint ${index}`);
  }

  const checkpoints = useWarRoomStore.getState().historyCheckpoints;
  assert.equal(checkpoints.length, 20);
  assert.equal(checkpoints[0]?.label, "Checkpoint 21");
  assert.equal(checkpoints.at(-1)?.label, "Checkpoint 2");
});

test("deleted notes can be restored from their immutable event", () => {
  resetStore();
  const id = useWarRoomStore.getState().addNote({
    title: "Recover me",
    body: "Important",
    category: "Original Idea",
  });
  useWarRoomStore.getState().deleteNote(id);
  const deletedEvent = useWarRoomStore.getState().activities[0];

  assert.equal(useWarRoomStore.getState().notes.some((note) => note.id === id), false);
  assert.equal(useWarRoomStore.getState().recycleBin[0]?.entityId, id);

  useWarRoomStore.getState().restoreDeletedItem(deletedEvent.id);
  assert.equal(useWarRoomStore.getState().notes.some((note) => note.id === id), true);
  assert.equal(useWarRoomStore.getState().activities[0]?.restoreOfEventId, deletedEvent.id);
});

test("restoring an entity removes every older trash copy of that entity", () => {
  resetStore();
  const id = useWarRoomStore.getState().addNote({
    title: "Repeated restore",
    body: "Important",
    category: "Original Idea",
  });
  useWarRoomStore.getState().deleteNote(id);
  const firstDeleteEvent = useWarRoomStore.getState().activities[0];
  const firstTrash = useWarRoomStore.getState().recycleBin[0]!;

  useWarRoomStore.getState().restoreDeletedItem(firstDeleteEvent.id);
  useWarRoomStore.getState().deleteNote(id);
  const secondDeleteEvent = useWarRoomStore.getState().activities[0];
  useWarRoomStore.setState((state) => ({
    recycleBin: [
      ...state.recycleBin,
      { ...firstTrash, id: "deleted_older_duplicate" },
    ],
  }));

  useWarRoomStore.getState().restoreDeletedItem(secondDeleteEvent.id);

  const state = useWarRoomStore.getState();
  assert.equal(state.notes.some((note) => note.id === id), true);
  assert.equal(
    state.recycleBin.some(
      (entry) => entry.entityKind === "note" && entry.entityId === id,
    ),
    false,
  );
});

test("task and decision soft deletes remain recoverable", () => {
  resetStore();
  useWarRoomStore.getState().addTask({ title: "Recover task" });
  useWarRoomStore.getState().addDecision({ title: "Recover decision" });
  const taskId = useWarRoomStore.getState().tasks[0]!.id;
  const decisionId = useWarRoomStore.getState().decisions[0]!.id;

  useWarRoomStore.getState().deleteTask(taskId);
  const taskDeleteEvent = useWarRoomStore.getState().activities[0];
  useWarRoomStore.getState().deleteDecision(decisionId);
  const decisionDeleteEvent = useWarRoomStore.getState().activities[0];

  useWarRoomStore.getState().restoreDeletedItem(taskDeleteEvent.id);
  useWarRoomStore.getState().restoreDeletedItem(decisionDeleteEvent.id);

  assert.equal(useWarRoomStore.getState().tasks.some((task) => task.id === taskId), true);
  assert.equal(
    useWarRoomStore.getState().decisions.some((decision) => decision.id === decisionId),
    true,
  );
});
