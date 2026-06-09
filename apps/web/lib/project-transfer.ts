import * as z4 from "zod/v4";
import { documentSchema } from "./schemas";
import {
  defaultWorkspaceSession,
  type ProjectCurrentState,
  type ProjectExportEnvelopeV2,
  type ProjectImportPreview,
  type ProjectPackageManifest,
  type ProjectWorkspaceState,
  type WarRoomDocument,
} from "./types";

export const PROJECT_TRANSFER_FORMAT = "ai-control-board-project" as const;
export const PROJECT_SCHEMA_VERSION = "2.0.0" as const;
export const PROJECT_PACKAGE_FORMAT = "ai-control-board-package" as const;
export const APP_VERSION = "0.1.0";

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

const currentStateWireSchema = z4.looseObject({
  warMapViews: z4.array(z4.unknown()),
  notes: z4.array(z4.unknown()),
  nodes: z4.array(z4.unknown()),
  edges: z4.array(z4.unknown()),
  tasks: z4.array(z4.unknown()),
  decisions: z4.array(z4.unknown()),
  apiRequirements: z4.array(z4.unknown()),
  apiResearchItems: z4.array(z4.unknown()),
  frontendScreens: z4.array(z4.unknown()),
  frontendFlows: z4.array(z4.unknown()),
  frontendComponents: z4.array(z4.unknown()),
  frontendStates: z4.array(z4.unknown()),
  frontendVisualSystemItems: z4.array(z4.unknown()),
  frontendAccessibilityChecks: z4.array(z4.unknown()),
  frontendPerformanceSignals: z4.array(z4.unknown()),
  backendHostingRequirements: z4.array(z4.unknown()),
  backendProviderEstimates: z4.array(z4.unknown()),
  backendSecurityChecks: z4.array(z4.unknown()),
  backendStorageProfiles: z4.array(z4.unknown()),
  backendUsageSnapshots: z4.array(z4.unknown()),
  backendReliabilitySignals: z4.array(z4.unknown()),
  roles: z4.array(z4.unknown()),
});

const projectWireSchema = z4.object({
  id: z4.string(),
  name: z4.string(),
  description: z4.string(),
  stage: z4.string(),
  progress: z4.number(),
  createdAt: z4.iso.datetime(),
  updatedAt: z4.iso.datetime(),
});

export const projectExportEnvelopeWireSchema = z4.object({
  format: z4.literal(PROJECT_TRANSFER_FORMAT),
  schemaVersion: z4.literal(PROJECT_SCHEMA_VERSION),
  appVersion: z4.string(),
  exportedAt: z4.iso.datetime(),
  exportType: z4.enum(["full-project", "ai-snapshot"]),
  project: projectWireSchema,
  currentState: currentStateWireSchema,
  workspaceState: z4.looseObject({
    layout: z4.record(z4.string(), z4.unknown()).or(z4.object({}).loose()),
    route: z4.string(),
    selectedCategory: z4.string(),
    activeWarMapViewId: z4.string(),
    activeNotebookSurface: z4.string(),
    noteSearch: z4.string(),
    noteTypeFilter: z4.string(),
    activityFilter: z4.string(),
    uiTheme: z4.string(),
    warmapDepthPattern: z4.string(),
    warmapSnapEnabled: z4.boolean(),
    warmapViewports: z4.record(z4.string(), z4.unknown()),
  }),
  history: z4.object({
    events: z4.array(z4.unknown()),
    checkpoints: z4.array(z4.unknown()),
  }),
  trash: z4.object({
    entries: z4.array(z4.unknown()),
  }),
  aiContext: z4.looseObject({
    authority: z4.string(),
    collectionGuide: z4.record(z4.string(), z4.string()),
    collectionCounts: z4.record(z4.string(), z4.number()),
  }),
});

export const PROJECT_EXPORT_JSON_SCHEMA = z4.toJSONSchema(
  projectExportEnvelopeWireSchema,
  {
    target: "draft-2020-12",
    io: "input",
  },
);

export const PROJECT_EXPORT_JSON_SCHEMA_TEXT = JSON.stringify(
  {
    $id: "https://ai-control-board.local/schemas/project-export-v2.schema.json",
    title: "AI Control Board Project Export v2",
    ...PROJECT_EXPORT_JSON_SCHEMA,
  },
  null,
  2,
);

export type ParsedProjectImport = {
  document: WarRoomDocument;
  preview: Omit<ProjectImportPreview, "token" | "conflict">;
};

function currentStateFromDocument(
  document: WarRoomDocument,
): ProjectCurrentState {
  return {
    warMapViews: document.warMapViews,
    notes: document.notes,
    nodes: document.nodes,
    edges: document.edges,
    tasks: document.tasks,
    decisions: document.decisions,
    apiRequirements: document.apiRequirements,
    apiResearchItems: document.apiResearchItems,
    frontendScreens: document.frontendScreens,
    frontendFlows: document.frontendFlows,
    frontendComponents: document.frontendComponents,
    frontendStates: document.frontendStates,
    frontendVisualSystemItems: document.frontendVisualSystemItems,
    frontendAccessibilityChecks: document.frontendAccessibilityChecks,
    frontendPerformanceSignals: document.frontendPerformanceSignals,
    backendHostingRequirements: document.backendHostingRequirements,
    backendProviderEstimates: document.backendProviderEstimates,
    backendSecurityChecks: document.backendSecurityChecks,
    backendStorageProfiles: document.backendStorageProfiles,
    backendUsageSnapshots: document.backendUsageSnapshots,
    backendReliabilitySignals: document.backendReliabilitySignals,
    roles: document.roles,
  };
}

function collectionCounts(currentState: ProjectCurrentState) {
  return Object.fromEntries(
    Object.entries(currentState)
      .filter(([, value]) => Array.isArray(value))
      .map(([key, value]) => [key, (value as unknown[]).length]),
  );
}

function relationshipIndex(document: WarRoomDocument) {
  const relationships: NonNullable<
    ProjectExportEnvelopeV2["aiContext"]["relationshipIndex"]
  > = [];
  const add = (
    fromType: string,
    fromId: string,
    toType: string,
    ids: string[],
    relationship: string,
  ) => {
    for (const toId of ids) {
      relationships.push({
        fromType,
        fromId,
        toType,
        toId,
        relationship,
      });
    }
  };

  for (const note of document.notes) {
    add("note", note.id, "node", note.linkedNodeIds, "documents");
    add("note", note.id, "task", note.linkedTaskIds, "supports");
  }
  for (const node of document.nodes) {
    add("node", node.id, "note", node.linkedNoteIds, "documented-by");
    add("node", node.id, "task", node.linkedTaskIds, "implemented-by");
    add("node", node.id, "decision", node.linkedDecisionIds, "governed-by");
  }
  for (const edge of document.edges) {
    relationships.push({
      fromType: "node",
      fromId: edge.source,
      toType: "node",
      toId: edge.target,
      relationship: edge.type || edge.label || "connected-to",
    });
  }
  return relationships;
}

function aiContext(
  document: WarRoomDocument,
  includeRelationshipIndex: boolean,
): ProjectExportEnvelopeV2["aiContext"] {
  return {
    authority:
      "Only currentState is authoritative live project data. history contains immutable past events and checkpoints. trash contains deleted recoverable entities; entries there are not active.",
    collectionGuide: {
      warMapViews: "Available project map views.",
      nodes: "Active visual architecture and planning entities.",
      edges: "Active visual connections between nodes.",
      notes: "Active notebook records.",
      tasks: "Active work items.",
      decisions: "Active decision records.",
      apiRequirements: "Tracked external API requirements.",
      frontendScreens: "Structured frontend planning records.",
      backendHostingRequirements: "Structured backend planning records.",
      history: "Past changes and snapshots; never treat these as current state.",
      trash: "Deleted recoverable data; never treat these as active.",
    },
    collectionCounts: collectionCounts(currentStateFromDocument(document)),
    relationshipIndex: includeRelationshipIndex
      ? relationshipIndex(document)
      : undefined,
  };
}

export function buildProjectExport(
  document: WarRoomDocument,
  exportType: ProjectExportEnvelopeV2["exportType"],
): ProjectExportEnvelopeV2 {
  const normalized = removeActiveTrashEntries(document);
  const workspaceState: ProjectWorkspaceState = {
    ...normalized.document.workspaceSession,
    layout: normalized.document.layout,
  };
  return {
    format: PROJECT_TRANSFER_FORMAT,
    schemaVersion: PROJECT_SCHEMA_VERSION,
    appVersion: APP_VERSION,
    exportedAt: new Date().toISOString(),
    exportType,
    project: normalized.document.project,
    currentState: currentStateFromDocument(normalized.document),
    workspaceState,
    history:
      exportType === "full-project"
        ? {
            events: normalized.document.activities,
            checkpoints: normalized.document.historyCheckpoints,
          }
        : { events: [], checkpoints: [] },
    trash:
      exportType === "full-project"
        ? { entries: normalized.document.recycleBin }
        : { entries: [] },
    aiContext: aiContext(normalized.document, exportType === "ai-snapshot"),
  };
}

export function serializeProjectExport(envelope: ProjectExportEnvelopeV2) {
  return JSON.stringify(envelope, null, 2);
}

function documentFromEnvelope(
  envelope: ProjectExportEnvelopeV2,
): WarRoomDocument {
  return {
    version: 1,
    project: envelope.project,
    ...envelope.currentState,
    activities: envelope.history.events,
    historyCheckpoints: envelope.history.checkpoints,
    recycleBin: envelope.trash.entries,
    layout: envelope.workspaceState.layout,
    workspaceSession: {
      ...defaultWorkspaceSession,
      ...envelope.workspaceState,
      layout: undefined,
    } as WarRoomDocument["workspaceSession"],
  };
}

function duplicateIds(items: Array<{ id: string }>) {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const item of items) {
    if (seen.has(item.id)) duplicates.add(item.id);
    seen.add(item.id);
  }
  return [...duplicates];
}

export function validateDocumentIntegrity(document: WarRoomDocument) {
  const errors: string[] = [];
  const collections = currentStateFromDocument(document) as Record<
    string,
    unknown
  >;
  for (const [name, value] of Object.entries(collections)) {
    if (!Array.isArray(value)) continue;
    const identifiable = value.filter(
      (item): item is { id: string } =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as { id?: unknown }).id === "string",
    );
    const duplicates = duplicateIds(identifiable);
    if (duplicates.length) {
      errors.push(
        `${name} contains duplicate IDs: ${duplicates.slice(0, 5).join(", ")}.`,
      );
    }
  }

  const sets = {
    node: new Set(document.nodes.map((item) => item.id)),
    note: new Set(document.notes.map((item) => item.id)),
    task: new Set(document.tasks.map((item) => item.id)),
    decision: new Set(document.decisions.map((item) => item.id)),
    role: new Set(document.roles.map((item) => item.id)),
    api: new Set(document.apiRequirements.map((item) => item.id)),
    screen: new Set(document.frontendScreens.map((item) => item.id)),
    flow: new Set(document.frontendFlows.map((item) => item.id)),
    component: new Set(document.frontendComponents.map((item) => item.id)),
    state: new Set(document.frontendStates.map((item) => item.id)),
  };

  const requireIds = (
    owner: string,
    field: string,
    ids: string[],
    target: Set<string>,
  ) => {
    const missing = ids.filter((id) => id && !target.has(id));
    if (missing.length) {
      errors.push(
        `${owner}.${field} references missing IDs: ${missing
          .slice(0, 5)
          .join(", ")}.`,
      );
    }
  };

  const genericReferenceFields: Array<
    [string, Set<string>]
  > = [
    ["linkedNodeIds", sets.node],
    ["linkedNoteIds", sets.note],
    ["linkedTaskIds", sets.task],
    ["linkedDecisionIds", sets.decision],
  ];
  for (const [collectionName, value] of Object.entries(collections)) {
    if (!Array.isArray(value)) continue;
    for (const item of value) {
      if (typeof item !== "object" || item === null) continue;
      const record = item as Record<string, unknown>;
      const owner = `${collectionName} ${String(record.id ?? "record")}`;
      for (const [field, target] of genericReferenceFields) {
        const ids = record[field];
        if (Array.isArray(ids) && ids.every((id) => typeof id === "string")) {
          requireIds(owner, field, ids, target);
        }
      }
    }
  }

  for (const edge of document.edges) {
    requireIds(`edge ${edge.id}`, "source", [edge.source], sets.node);
    requireIds(`edge ${edge.id}`, "target", [edge.target], sets.node);
  }
  for (const node of document.nodes) {
    requireIds(`node ${node.id}`, "parentNodeId", [node.parentNodeId ?? ""], sets.node);
    requireIds(`node ${node.id}`, "linkedNoteIds", node.linkedNoteIds, sets.note);
    requireIds(`node ${node.id}`, "linkedTaskIds", node.linkedTaskIds, sets.task);
    requireIds(
      `node ${node.id}`,
      "linkedDecisionIds",
      node.linkedDecisionIds,
      sets.decision,
    );
  }
  for (const note of document.notes) {
    requireIds(`note ${note.id}`, "linkedNodeIds", note.linkedNodeIds, sets.node);
    requireIds(`note ${note.id}`, "linkedTaskIds", note.linkedTaskIds, sets.task);
  }
  for (const task of document.tasks) {
    requireIds(`task ${task.id}`, "linkedNodeId", [task.linkedNodeId ?? ""], sets.node);
    requireIds(`task ${task.id}`, "linkedNoteIds", task.linkedNoteIds, sets.note);
    requireIds(
      `task ${task.id}`,
      "assignedRoleId",
      [task.assignedRoleId],
      sets.role,
    );
  }
  for (const decision of document.decisions) {
    requireIds(
      `decision ${decision.id}`,
      "linkedNodeId",
      [decision.linkedNodeId ?? ""],
      sets.node,
    );
    requireIds(
      `decision ${decision.id}`,
      "linkedNoteIds",
      decision.linkedNoteIds,
      sets.note,
    );
    requireIds(
      `decision ${decision.id}`,
      "linkedTaskIds",
      decision.linkedTaskIds,
      sets.task,
    );
  }
  for (const screen of document.frontendScreens) {
    requireIds(`screen ${screen.id}`, "flowIds", screen.flowIds, sets.flow);
    requireIds(
      `screen ${screen.id}`,
      "componentIds",
      screen.componentIds,
      sets.component,
    );
    requireIds(`screen ${screen.id}`, "stateIds", screen.stateIds, sets.state);
  }
  for (const flow of document.frontendFlows) {
    requireIds(
      `flow ${flow.id}`,
      "entryScreenId",
      [flow.entryScreenId ?? ""],
      sets.screen,
    );
    requireIds(
      `flow ${flow.id}`,
      "exitScreenId",
      [flow.exitScreenId ?? ""],
      sets.screen,
    );
  }
  for (const component of document.frontendComponents) {
    requireIds(
      `component ${component.id}`,
      "screenIds",
      component.screenIds,
      sets.screen,
    );
  }
  for (const state of document.frontendStates) {
    requireIds(
      `state ${state.id}`,
      "screenId",
      [state.screenId ?? ""],
      sets.screen,
    );
    requireIds(
      `state ${state.id}`,
      "componentId",
      [state.componentId ?? ""],
      sets.component,
    );
  }
  for (const requirement of document.apiRequirements) {
    requireIds(
      `API ${requirement.id}`,
      "linkedNodeIds",
      requirement.linkedNodeIds,
      sets.node,
    );
    requireIds(
      `API ${requirement.id}`,
      "linkedTaskIds",
      requirement.linkedTaskIds,
      sets.task,
    );
    requireIds(
      `API ${requirement.id}`,
      "linkedDecisionIds",
      requirement.linkedDecisionIds,
      sets.decision,
    );
    requireIds(
      `API ${requirement.id}`,
      "approvedDecisionId",
      [requirement.approvedDecisionId ?? ""],
      sets.decision,
    );
  }
  for (const research of document.apiResearchItems) {
    requireIds(
      `API research ${research.id}`,
      "relatedApiIds",
      research.relatedApiIds,
      sets.api,
    );
  }

  const activeByKind: Record<string, Set<string>> = {
    note: sets.note,
    task: sets.task,
    decision: sets.decision,
    node: sets.node,
    edge: new Set(document.edges.map((item) => item.id)),
  };
  for (const entry of document.recycleBin) {
    if (activeByKind[entry.entityKind]?.has(entry.entityId)) {
      errors.push(
        `Entity ${entry.entityKind}:${entry.entityId} exists in both current state and trash.`,
      );
    }
  }
  return errors;
}

function removeActiveTrashEntries(document: WarRoomDocument) {
  const activeByKind: Record<string, Set<string>> = {
    note: new Set(document.notes.map((item) => item.id)),
    task: new Set(document.tasks.map((item) => item.id)),
    decision: new Set(document.decisions.map((item) => item.id)),
    node: new Set(document.nodes.map((item) => item.id)),
    edge: new Set(document.edges.map((item) => item.id)),
  };
  const stale = document.recycleBin.filter((entry) =>
    activeByKind[entry.entityKind]?.has(entry.entityId),
  );
  return {
    document: {
      ...document,
      recycleBin: document.recycleBin.filter(
        (entry) => !activeByKind[entry.entityKind]?.has(entry.entityId),
      ),
    },
    warnings: stale.length
      ? [
          `Removed ${stale.length} stale recycle-bin entr${
            stale.length === 1 ? "y" : "ies"
          } because the live entity is authoritative.`,
        ]
      : [],
  };
}

function parseJson(content: string) {
  try {
    return { ok: true as const, value: JSON.parse(content) as unknown };
  } catch {
    return {
      ok: false as const,
      error: "The selected file is not valid JSON.",
    };
  }
}

function previewBase(
  document: WarRoomDocument,
  input: {
    filename: string;
    sourceFormat: ProjectImportPreview["sourceFormat"];
    sourceAppVersion: string;
    schemaVersion: string;
    exportedAt?: string;
    exportType: ProjectImportPreview["exportType"];
    warnings?: string[];
    errors?: string[];
  },
): Omit<ProjectImportPreview, "token" | "conflict"> {
  return {
    filename: input.filename,
    project: document.project,
    sourceFormat: input.sourceFormat,
    sourceAppVersion: input.sourceAppVersion,
    schemaVersion: input.schemaVersion,
    exportedAt: input.exportedAt,
    exportType: input.exportType,
    collectionCounts: collectionCounts(currentStateFromDocument(document)),
    historyCount: document.activities.length,
    checkpointCount: document.historyCheckpoints.length,
    trashCount: document.recycleBin.length,
    warnings: input.warnings ?? [],
    errors: input.errors ?? [],
  };
}

function parseEnvelopeJson(
  filename: string,
  content: string,
  sourceFormat: "v2-json" | "v2-zip",
): ParsedProjectImport {
  const json = parseJson(content);
  if (!json.ok) throw new Error(json.error);
  const wire = projectExportEnvelopeWireSchema.safeParse(json.value);
  if (!wire.success) {
    throw new Error("The file does not match the project export v2 structure.");
  }
  const envelope = json.value as ProjectExportEnvelopeV2;
  if (envelope.exportType === "ai-snapshot") {
    throw new Error(
      "AI analysis snapshots are read-only and cannot be imported as project backups.",
    );
  }
  const parsed = documentSchema.safeParse(documentFromEnvelope(envelope));
  if (!parsed.success) {
    throw new Error(
      `Project data failed schema validation: ${parsed.error.issues[0]?.path.join(".") || "document"}.`,
    );
  }
  const cleaned = removeActiveTrashEntries(parsed.data);
  const errors = validateDocumentIntegrity(cleaned.document);
  return {
    document: cleaned.document,
    preview: previewBase(cleaned.document, {
      filename,
      sourceFormat,
      sourceAppVersion: envelope.appVersion,
      schemaVersion: envelope.schemaVersion,
      exportedAt: envelope.exportedAt,
      exportType: envelope.exportType,
      warnings: cleaned.warnings,
      errors,
    }),
  };
}

export function parseProjectJsonImport(
  filename: string,
  content: string,
): ParsedProjectImport {
  const json = parseJson(content);
  if (!json.ok) throw new Error(json.error);
  if (
    typeof json.value === "object" &&
    json.value !== null &&
    "format" in json.value
  ) {
    return parseEnvelopeJson(filename, content, "v2-json");
  }
  const parsed = documentSchema.safeParse(json.value);
  if (!parsed.success) {
    throw new Error("JSON does not match a supported Control Board project schema.");
  }
  const cleaned = removeActiveTrashEntries(parsed.data);
  const errors = validateDocumentIntegrity(cleaned.document);
  return {
    document: cleaned.document,
    preview: previewBase(cleaned.document, {
      filename,
      sourceFormat: "legacy-v1-json",
      sourceAppVersion: "legacy",
      schemaVersion: "1",
      exportType: "legacy-full-project",
      warnings: [
        "This legacy v1 project will be migrated to the v2 transfer format.",
        ...cleaned.warnings,
      ],
      errors,
    }),
  };
}

const crcTable = Array.from({ length: 256 }, (_, value) => {
  let crc = value;
  for (let bit = 0; bit < 8; bit += 1) {
    crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
  }
  return crc >>> 0;
});

function crc32(bytes: Uint8Array) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc = crcTable[(crc ^ byte) & 0xff]! ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function concatBytes(parts: Uint8Array[]) {
  const output = new Uint8Array(
    parts.reduce((total, part) => total + part.length, 0),
  );
  let offset = 0;
  for (const part of parts) {
    output.set(part, offset);
    offset += part.length;
  }
  return output;
}

function u16(value: number) {
  const bytes = new Uint8Array(2);
  new DataView(bytes.buffer).setUint16(0, value, true);
  return bytes;
}

function u32(value: number) {
  const bytes = new Uint8Array(4);
  new DataView(bytes.buffer).setUint32(0, value >>> 0, true);
  return bytes;
}

export function createStoredZip(entries: Record<string, Uint8Array>) {
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let localOffset = 0;
  let count = 0;

  for (const [name, content] of Object.entries(entries)) {
    if (!isSafeZipPath(name)) throw new Error(`Unsafe ZIP path: ${name}`);
    const nameBytes = textEncoder.encode(name);
    const crc = crc32(content);
    const localHeader = concatBytes([
      u32(0x04034b50),
      u16(20),
      u16(0x0800),
      u16(0),
      u16(0),
      u16(0),
      u32(crc),
      u32(content.length),
      u32(content.length),
      u16(nameBytes.length),
      u16(0),
      nameBytes,
    ]);
    localParts.push(localHeader, content);
    centralParts.push(
      concatBytes([
        u32(0x02014b50),
        u16(20),
        u16(20),
        u16(0x0800),
        u16(0),
        u16(0),
        u16(0),
        u32(crc),
        u32(content.length),
        u32(content.length),
        u16(nameBytes.length),
        u16(0),
        u16(0),
        u16(0),
        u16(0),
        u32(0),
        u32(localOffset),
        nameBytes,
      ]),
    );
    localOffset += localHeader.length + content.length;
    count += 1;
  }

  const central = concatBytes(centralParts);
  return concatBytes([
    ...localParts,
    central,
    concatBytes([
      u32(0x06054b50),
      u16(0),
      u16(0),
      u16(count),
      u16(count),
      u32(central.length),
      u32(localOffset),
      u16(0),
    ]),
  ]);
}

function isSafeZipPath(path: string) {
  return (
    Boolean(path) &&
    !path.startsWith("/") &&
    !path.startsWith("\\") &&
    !/^[a-zA-Z]:/.test(path) &&
    !path.split(/[\\/]/).includes("..")
  );
}

function findEocd(bytes: Uint8Array) {
  const start = Math.max(0, bytes.length - 65_557);
  for (let offset = bytes.length - 22; offset >= start; offset -= 1) {
    if (new DataView(bytes.buffer, bytes.byteOffset + offset, 4).getUint32(0, true) === 0x06054b50) {
      return offset;
    }
  }
  return -1;
}

export function readStoredZip(bytes: Uint8Array) {
  const eocdOffset = findEocd(bytes);
  if (eocdOffset < 0) throw new Error("Invalid ZIP: end record not found.");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const entryCount = view.getUint16(eocdOffset + 10, true);
  const centralOffset = view.getUint32(eocdOffset + 16, true);
  const entries: Record<string, Uint8Array> = {};
  let offset = centralOffset;

  for (let index = 0; index < entryCount; index += 1) {
    if (view.getUint32(offset, true) !== 0x02014b50) {
      throw new Error("Invalid ZIP central directory.");
    }
    const method = view.getUint16(offset + 10, true);
    const crc = view.getUint32(offset + 16, true);
    const compressedSize = view.getUint32(offset + 20, true);
    const uncompressedSize = view.getUint32(offset + 24, true);
    const nameLength = view.getUint16(offset + 28, true);
    const extraLength = view.getUint16(offset + 30, true);
    const commentLength = view.getUint16(offset + 32, true);
    const localHeaderOffset = view.getUint32(offset + 42, true);
    const name = textDecoder.decode(
      bytes.subarray(offset + 46, offset + 46 + nameLength),
    );
    if (!isSafeZipPath(name)) throw new Error(`Unsafe ZIP path: ${name}`);
    if (method !== 0) {
      throw new Error(`Unsupported ZIP compression for ${name}.`);
    }
    if (compressedSize !== uncompressedSize) {
      throw new Error(`Invalid stored ZIP size for ${name}.`);
    }
    if (view.getUint32(localHeaderOffset, true) !== 0x04034b50) {
      throw new Error(`Invalid local ZIP header for ${name}.`);
    }
    const localNameLength = view.getUint16(localHeaderOffset + 26, true);
    const localExtraLength = view.getUint16(localHeaderOffset + 28, true);
    const dataOffset =
      localHeaderOffset + 30 + localNameLength + localExtraLength;
    const content = bytes.slice(dataOffset, dataOffset + uncompressedSize);
    if (content.length !== uncompressedSize || crc32(content) !== crc) {
      throw new Error(`ZIP integrity check failed for ${name}.`);
    }
    if (entries[name]) throw new Error(`ZIP contains duplicate path ${name}.`);
    entries[name] = content;
    offset += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

async function sha256(bytes: Uint8Array) {
  const source = new Uint8Array(bytes);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", source);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function buildProjectPackage(envelope: ProjectExportEnvelopeV2) {
  if (envelope.exportType !== "full-project") {
    throw new Error("Only full projects can be packaged.");
  }
  const projectBytes = textEncoder.encode(serializeProjectExport(envelope));
  const schemaBytes = textEncoder.encode(PROJECT_EXPORT_JSON_SCHEMA_TEXT);
  const manifest: ProjectPackageManifest = {
    format: PROJECT_PACKAGE_FORMAT,
    packageVersion: 1,
    schemaVersion: PROJECT_SCHEMA_VERSION,
    appVersion: APP_VERSION,
    exportedAt: envelope.exportedAt,
    projectId: envelope.project.id,
    files: [
      {
        path: "project.json",
        mediaType: "application/json",
        sha256: await sha256(projectBytes),
        size: projectBytes.length,
      },
      {
        path: "project.schema.json",
        mediaType: "application/schema+json",
        sha256: await sha256(schemaBytes),
        size: schemaBytes.length,
      },
    ],
  };
  return createStoredZip({
    "manifest.json": textEncoder.encode(JSON.stringify(manifest, null, 2)),
    "project.json": projectBytes,
    "project.schema.json": schemaBytes,
  });
}

function parseManifest(bytes: Uint8Array): ProjectPackageManifest {
  const json = parseJson(textDecoder.decode(bytes));
  if (!json.ok) throw new Error("Package manifest is not valid JSON.");
  const manifest = json.value as Partial<ProjectPackageManifest>;
  if (
    manifest.format !== PROJECT_PACKAGE_FORMAT ||
    manifest.packageVersion !== 1 ||
    manifest.schemaVersion !== PROJECT_SCHEMA_VERSION ||
    !Array.isArray(manifest.files)
  ) {
    throw new Error("Package manifest is unsupported or incomplete.");
  }
  return manifest as ProjectPackageManifest;
}

export async function parseProjectPackageImport(
  filename: string,
  bytes: Uint8Array,
): Promise<ParsedProjectImport> {
  const entries = readStoredZip(bytes);
  const manifestBytes = entries["manifest.json"];
  if (!manifestBytes) throw new Error("ZIP package is missing manifest.json.");
  const manifest = parseManifest(manifestBytes);
  const declared = new Set(manifest.files.map((file) => file.path));
  for (const required of ["project.json", "project.schema.json"] as const) {
    if (!declared.has(required) || !entries[required]) {
      throw new Error(`ZIP package is missing declared file ${required}.`);
    }
  }
  for (const file of manifest.files) {
    const content = entries[file.path];
    if (!content) throw new Error(`ZIP package is missing ${file.path}.`);
    if (content.length !== file.size || (await sha256(content)) !== file.sha256) {
      throw new Error(`Checksum verification failed for ${file.path}.`);
    }
  }
  const parsed = parseEnvelopeJson(
    filename,
    textDecoder.decode(entries["project.json"]),
    "v2-zip",
  );
  if (manifest.projectId !== parsed.document.project.id) {
    throw new Error("Package manifest project ID does not match project.json.");
  }
  return parsed;
}

export async function parseProjectImportArtifact(
  filename: string,
  bytes: Uint8Array,
) {
  if (filename.toLowerCase().endsWith(".zip")) {
    return parseProjectPackageImport(filename, bytes);
  }
  return parseProjectJsonImport(filename, textDecoder.decode(bytes));
}
