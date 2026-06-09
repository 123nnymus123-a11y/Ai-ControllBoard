import assert from "node:assert/strict";
import test from "node:test";
import { starterDocument } from "./starter-data";
import {
  buildProjectExport,
  serializeProjectExport,
} from "./project-transfer";
import {
  documentFromStoredRaw,
  normalizeDocument,
  parseProjectImport,
  persistencePatchForResult,
  persistWithRetry,
  useWarRoomStore,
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

test("addEdge allows multiple edges between the same node pair", () => {
  const store = useWarRoomStore;
  const previous = {
    nodes: structuredClone(store.getState().nodes),
    edges: structuredClone(store.getState().edges),
    activeWarMapViewId: store.getState().activeWarMapViewId,
  };

  try {
    const source = {
      ...structuredClone(starterDocument.nodes[0]),
      id: "node_source_same_pair",
      viewId: "overview" as const,
      position: { x: 40, y: 60 },
    };
    const target = {
      ...structuredClone(starterDocument.nodes[0]),
      id: "node_target_same_pair",
      viewId: "overview" as const,
      position: { x: 420, y: 260 },
    };

    store.setState({
      nodes: [source, target],
      edges: [],
      activeWarMapViewId: "overview",
    });

    const { addEdge } = store.getState();
    addEdge(source.id, target.id, "right", "left");
    addEdge(source.id, target.id, "right", "left");
    addEdge(source.id, target.id, "bottom", "top");

    const matchingEdges = store
      .getState()
      .edges.filter((edge) => edge.source === source.id && edge.target === target.id && edge.viewId === "overview");

    assert.equal(matchingEdges.length, 3);
    assert.equal(new Set(matchingEdges.map((edge) => edge.id)).size, 3);
  } finally {
    store.setState(previous);
  }
});

test("addEdge still rejects cross-view node connections", () => {
  const store = useWarRoomStore;
  const previous = {
    nodes: structuredClone(store.getState().nodes),
    edges: structuredClone(store.getState().edges),
    activeWarMapViewId: store.getState().activeWarMapViewId,
  };

  try {
    const source = {
      ...structuredClone(starterDocument.nodes[0]),
      id: "node_source_cross_view",
      viewId: "overview" as const,
      position: { x: 100, y: 120 },
    };
    const target = {
      ...structuredClone(starterDocument.nodes[0]),
      id: "node_target_cross_view",
      viewId: "frontend" as const,
      position: { x: 500, y: 320 },
    };

    store.setState({
      nodes: [source, target],
      edges: [],
      activeWarMapViewId: "overview",
    });

    store.getState().addEdge(source.id, target.id, "right", "left");

    assert.equal(store.getState().edges.length, 0);
  } finally {
    store.setState(previous);
  }
});

test("import conflicts support copy and replace without remapping entity IDs", async () => {
  const store = useWarRoomStore;
  const previous = store.getState();
  const source = structuredClone(starterDocument);
  const record: ProjectRecord = {
    ...source.project,
    lastOpenedAt: source.project.updatedAt,
  };

  try {
    store.setState({
      ...source,
      projects: [record],
      currentProjectId: source.project.id,
      hydrated: true,
    });
    const content = serializeProjectExport(
      buildProjectExport(source, "full-project"),
    );
    const preview = await store.getState().previewProjectImport({
      filename: "project.json",
      bytes: new TextEncoder().encode(content),
    });
    assert.equal(preview.conflict, true);

    const copyResult = await store.getState().commitProjectImport("copy");
    assert.equal(copyResult.ok, true);
    assert.notEqual(store.getState().project.id, source.project.id);
    assert.match(store.getState().project.name, /Imported copy$/);
    assert.deepEqual(
      store.getState().nodes.map((node) => node.id),
      source.nodes.map((node) => node.id),
    );

    await store.getState().previewProjectImport({
      filename: "project.json",
      bytes: new TextEncoder().encode(content),
    });
    const replaceResult = await store.getState().commitProjectImport("replace");
    assert.equal(replaceResult.ok, true);
    assert.equal(store.getState().project.id, source.project.id);
    assert.equal(
      store.getState().projects.filter((project) => project.id === source.project.id)
        .length,
      1,
    );
  } finally {
    store.setState(previous, true);
  }
});
