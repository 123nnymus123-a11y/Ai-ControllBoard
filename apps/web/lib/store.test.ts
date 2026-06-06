import assert from "node:assert/strict";
import test from "node:test";
import { starterDocument } from "./starter-data";
import {
  documentFromStoredRaw,
  normalizeDocument,
  parseProjectImport,
  persistencePatchForResult,
  persistWithRetry,
} from "./store";
import type { ProjectRecord, WarRoomDocument } from "./types";

type PersistencePatch = Partial<{
  persistenceStatus: string;
  dirty: boolean;
  lastError?: string;
}>;

test("imports a valid project document", () => {
  const result = parseProjectImport(JSON.stringify(starterDocument));

  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.document.project.name, starterDocument.project.name);
    assert.equal(result.document.version, 1);
  }
});

test("rejects invalid JSON imports", () => {
  const result = parseProjectImport("{not-json");

  assert.deepEqual(result, {
    ok: false,
    error: "Import failed: the selected file is not valid JSON.",
  });
});

test("rejects schema-invalid imports", () => {
  const result = parseProjectImport(JSON.stringify({ version: 1 }));

  assert.deepEqual(result, {
    ok: false,
    error: "Import failed: JSON does not match the WarRoom project schema.",
  });
});

test("falls back visibly when stored project data is corrupt", () => {
  const record: ProjectRecord = {
    id: "project_corrupt",
    name: "Corrupt Project",
    description: "Broken JSON on disk",
    stage: "Planning",
    progress: 42,
    createdAt: "2026-05-27T10:00:00.000Z",
    updatedAt: "2026-05-27T10:30:00.000Z",
    lastOpenedAt: "2026-05-27T10:30:00.000Z",
  };

  const result = documentFromStoredRaw(record, "{broken");

  assert.equal(result.document.project.id, record.id);
  assert.equal(result.document.project.name, record.name);
  assert.match(result.warning ?? "", /Could not read stored project data/);
});

test("failed persistence keeps edits dirty", () => {
  const patch = persistencePatchForResult(3, 3, {
    ok: false,
    error: "disk full",
  }) as PersistencePatch;

  assert.equal(patch.persistenceStatus, "error");
  assert.equal(patch.dirty, true);
  assert.equal(patch.lastError, "disk full");
});

test("successful retry clears persistence error state", async () => {
  const hadWindow = Reflect.has(globalThis, "window");
  const previousWindow = Reflect.get(globalThis, "window");
  const previousConsoleError = console.error;
  Reflect.set(globalThis, "window", {});
  console.error = () => undefined;
  let attempts = 0;

  try {
    const result = await persistWithRetry(async () => {
      attempts += 1;
      if (attempts === 1) throw new Error("first attempt failed");
    }, "save failed");
    const patch = persistencePatchForResult(4, 4, result) as PersistencePatch;

    assert.equal(attempts, 2);
    assert.equal(result.ok, true);
    assert.equal(patch.persistenceStatus, "saved");
    assert.equal(patch.dirty, false);
    assert.equal(patch.lastError, undefined);
  } finally {
    if (!hadWindow) {
      Reflect.deleteProperty(globalThis, "window");
    } else {
      Reflect.set(globalThis, "window", previousWindow);
    }
    console.error = previousConsoleError;
  }
});

test("normalization preserves non-overview WarMap view ids", () => {
  const document: WarRoomDocument = {
    ...structuredClone(starterDocument),
    nodes: [
      {
        ...starterDocument.nodes[0],
        id: "node_frontend",
        viewId: "frontend",
        targetViewId: "backend",
        position: { x: 10, y: 20 },
      },
    ],
    edges: [
      {
        id: "edge_frontend",
        viewId: "frontend",
        source: "node_frontend",
        target: "node_frontend",
      },
    ],
  };

  const normalized = normalizeDocument(document);

  assert.equal(normalized.nodes[0]?.viewId, "frontend");
  assert.equal(normalized.nodes[0]?.targetViewId, "backend");
  assert.deepEqual(normalized.nodes[0]?.position, { x: 10, y: 20 });
  assert.equal(normalized.edges[0]?.viewId, "frontend");
});
