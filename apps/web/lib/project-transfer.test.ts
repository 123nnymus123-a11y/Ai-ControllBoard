import assert from "node:assert/strict";
import test from "node:test";
import { starterDocument } from "./starter-data";
import {
  buildProjectExport,
  buildProjectPackage,
  createStoredZip,
  parseProjectImportArtifact,
  parseProjectJsonImport,
  readStoredZip,
  serializeProjectExport,
  validateDocumentIntegrity,
} from "./project-transfer";
import type { WarRoomDocument } from "./types";

function completeDocument(): WarRoomDocument {
  return {
    ...structuredClone(starterDocument),
    workspaceSession: {
      ...structuredClone(starterDocument.workspaceSession),
      route: "/tasks",
      activeWarMapViewId: "frontend",
      selectedNodeId: starterDocument.nodes[0]?.id,
      uiTheme: "professional",
      warmapDepthPattern: "grid",
      warmapSnapEnabled: false,
      warmapViewports: {
        overview: { x: 112, y: -48, zoom: 1.35 },
        frontend: { x: 20, y: 30, zoom: 0.9 },
      },
    },
    layout: {
      ...structuredClone(starterDocument.layout),
      panels: {
        ...structuredClone(starterDocument.layout.panels),
        notebook: {
          ...starterDocument.layout.panels.notebook,
          size: 412,
        },
      },
    },
  };
}

test("full v2 JSON round-trips project and workspace state", () => {
  const document = completeDocument();
  const envelope = buildProjectExport(document, "full-project");
  const parsed = parseProjectJsonImport(
    "project.json",
    serializeProjectExport(envelope),
  );

  assert.deepEqual(parsed.preview.errors, []);
  assert.deepEqual(parsed.document.project, document.project);
  assert.deepEqual(
    parsed.document.nodes,
    JSON.parse(JSON.stringify(document.nodes)),
  );
  assert.deepEqual(
    parsed.document.layout,
    JSON.parse(JSON.stringify(document.layout)),
  );
  assert.deepEqual(
    JSON.parse(JSON.stringify(parsed.document.workspaceSession)),
    JSON.parse(JSON.stringify(document.workspaceSession)),
  );
  assert.deepEqual(parsed.document.activities, document.activities);
  assert.deepEqual(parsed.document.recycleBin, document.recycleBin);
});

test("ZIP package and full JSON produce equivalent documents", async () => {
  const envelope = buildProjectExport(completeDocument(), "full-project");
  const zip = await buildProjectPackage(envelope);
  const fromZip = await parseProjectImportArtifact("project.zip", zip);
  const fromJson = await parseProjectImportArtifact(
    "project.json",
    new TextEncoder().encode(serializeProjectExport(envelope)),
  );

  assert.deepEqual(fromZip.document, fromJson.document);
  assert.equal(fromZip.preview.sourceFormat, "v2-zip");
});

test("AI snapshot omits history and cannot be imported", () => {
  const envelope = buildProjectExport(completeDocument(), "ai-snapshot");

  assert.equal(envelope.history.events.length, 0);
  assert.equal(envelope.history.checkpoints.length, 0);
  assert.equal(envelope.trash.entries.length, 0);
  assert.ok((envelope.aiContext.relationshipIndex?.length ?? 0) > 0);
  assert.throws(
    () =>
      parseProjectJsonImport(
        "snapshot.json",
        serializeProjectExport(envelope),
      ),
    /read-only/,
  );
});

test("legacy migration removes active entities duplicated in trash", () => {
  const legacy = completeDocument();
  const activeNode = legacy.nodes[0]!;
  legacy.recycleBin = [
    {
      id: "deleted_duplicate",
      entityKind: "node",
      entityId: activeNode.id,
      label: activeNode.title,
      deletedAt: "2026-06-09T10:00:00.000Z",
      payload: activeNode as unknown as Record<string, unknown>,
    },
  ];

  const parsed = parseProjectJsonImport("legacy.json", JSON.stringify(legacy));

  assert.equal(parsed.document.recycleBin.length, 0);
  assert.match(parsed.preview.warnings.join(" "), /live entity is authoritative/);
});

test("v2 import removes stale trash entries created by older restore behavior", () => {
  const document = completeDocument();
  const activeNode = document.nodes[0]!;
  document.recycleBin = [
    {
      id: "deleted_old_restore",
      entityKind: "node",
      entityId: activeNode.id,
      label: activeNode.title,
      deletedAt: "2026-06-09T10:00:00.000Z",
      payload: activeNode as unknown as Record<string, unknown>,
    },
  ];
  const envelope = buildProjectExport(completeDocument(), "full-project");
  envelope.trash.entries = document.recycleBin;

  const parsed = parseProjectJsonImport(
    "project.json",
    serializeProjectExport(envelope),
  );

  assert.equal(parsed.preview.errors.length, 0);
  assert.equal(parsed.document.recycleBin.length, 0);
  assert.match(parsed.preview.warnings.join(" "), /live entity is authoritative/);
});

test("new v2 exports never include active entities in trash", () => {
  const document = completeDocument();
  const activeNode = document.nodes[0]!;
  document.recycleBin = [
    {
      id: "deleted_stale",
      entityKind: "node",
      entityId: activeNode.id,
      label: activeNode.title,
      deletedAt: "2026-06-09T10:00:00.000Z",
      payload: activeNode as unknown as Record<string, unknown>,
    },
  ];

  const envelope = buildProjectExport(document, "full-project");

  assert.equal(envelope.trash.entries.length, 0);
});

test("integrity validation blocks dangling edges and active-trash overlap", () => {
  const document = completeDocument();
  document.edges = [
    {
      id: "edge_invalid",
      viewId: "overview",
      source: "missing_node",
      target: document.nodes[0]!.id,
    },
  ];
  document.recycleBin = [
    {
      id: "deleted_active",
      entityKind: "node",
      entityId: document.nodes[0]!.id,
      label: document.nodes[0]!.title,
      deletedAt: "2026-06-09T10:00:00.000Z",
      payload: {},
    },
  ];

  const errors = validateDocumentIntegrity(document);
  assert.match(errors.join(" "), /missing IDs/);
  assert.match(errors.join(" "), /both current state and trash/);
});

test("ZIP reader rejects traversal paths", () => {
  assert.throws(
    () => createStoredZip({ "../project.json": new Uint8Array([1]) }),
    /Unsafe ZIP path/,
  );
});

test("package parser rejects checksum mismatches", async () => {
  const envelope = buildProjectExport(completeDocument(), "full-project");
  const zip = await buildProjectPackage(envelope);
  const entries = readStoredZip(zip);
  const project = entries["project.json"]!.slice();
  project[project.length - 2] ^= 1;
  const corrupted = createStoredZip({
    ...entries,
    "project.json": project,
  });

  await assert.rejects(
    () => parseProjectImportArtifact("project.zip", corrupted),
    /Checksum verification failed/,
  );
});
