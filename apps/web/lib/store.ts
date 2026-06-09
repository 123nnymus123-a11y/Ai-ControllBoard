"use client";

import { create } from "zustand";
import { documentSchema, projectIndexSchema } from "./schemas";
import { starterDocument } from "./starter-data";
import {
  ActivityEvent,
  ActivityFilter,
  AuditEventKind,
  ApiEnvironmentRecord,
  ApiRequirement,
  ApiRequirementSuggestion,
  ApiProviderComparison,
  ApiResearchItem,
  BackendHostingRequirement,
  BackendProviderEstimate,
  BackendReliabilitySignal,
  BackendSecurityCheck,
  BackendStorageProfile,
  BackendUsageSnapshot,
  defaultWarMapViews,
  defaultWorkspaceSession,
  CaptureType,
  defaultWorkspaceLayout,
  Decision,
  DecisionStatus,
  FrontendAccessibilityCheck,
  FrontendComponent,
  FrontendFlow,
  FrontendPerformanceSignal,
  FrontendScreen,
  FrontendStateDefinition,
  FrontendStatus,
  FrontendSuggestion,
  FrontendVisualSystemItem,
  HistoryMilestoneKind,
  Note,
  NoteCategory,
  NotebookSurfaceId,
  NodeDetailMode,
  NodeStatus,
  PanelId,
  PlanningRole,
  Priority,
  Project,
  ProjectIndex,
  ProjectRecord,
  ProjectExportEnvelopeV2,
  ProjectImportPreview,
  ProjectImportResolution,
  Task,
  TaskStatus,
  WarMapEdge,
  WarMapNode,
  WarMapViewId,
  WarRoomDocument,
  UITheme,
  WarMapViewport,
  WarmapDepthPattern,
} from "./types";
import { nowIso, uid } from "./utils";
import { auditCsv, coreSnapshot, eventKindFromLegacy, sessionIdFor } from "./history-utils";
import {
  deleteRawProjectDocument,
  loadRawDocument,
  loadRawProjectDocument,
  loadRawProjectIndex,
  saveRawProjectDocument,
  saveRawProjectIndex,
} from "./storage-adapter";
import { normalizeNodeSize } from "./node-size";
import {
  buildProjectExport,
  parseProjectImportArtifact,
  parseProjectJsonImport,
} from "./project-transfer";

const legacyStorageKey = "dev-warroom-document-v1";
const projectIndexKey = "dev-warroom-project-index-v1";
const projectDocumentPrefix = "dev-warroom-project-document-v1:";
const uiThemeKey = "dev-warroom-ui-theme";
const warmapDepthPatternKey = "dev-warroom-warmap-depth-pattern";

function loadInitialUITheme(): UITheme {
  if (typeof window === "undefined") return "dark";
  try {
    const stored = localStorage.getItem(uiThemeKey);
    if (stored === "dark" || stored === "light" || stored === "professional" || stored === "bloomberg") {
      return stored;
    }
  } catch {}
  return "dark";
}

function loadInitialWarmapDepthPattern(): WarmapDepthPattern {
  if (typeof window === "undefined") return "dots";
  try {
    const stored = localStorage.getItem(warmapDepthPatternKey);
    if (stored === "dots" || stored === "lines" || stored === "grid") {
      return stored;
    }
  } catch {}
  return "dots";
}

function projectDocumentKey(projectId: string) {
  return `${projectDocumentPrefix}${projectId}`;
}

export type PersistenceStatus = "idle" | "saving" | "saved" | "error";

export type StoreNotice = {
  tone: "success" | "error" | "info";
  message: string;
};

export type PersistenceResult =
  | { ok: true; savedAt: string }
  | { ok: false; error: string };

export type ImportProjectResult =
  | { ok: true; projectId: string; message: string }
  | { ok: false; error: string };

type LoadProjectDocumentResult = {
  document: WarRoomDocument;
  warning?: string;
};

type LoadProjectIndexResult = {
  index: ProjectIndex;
  warning?: string;
};

type PendingProjectImport = {
  token: string;
  document: WarRoomDocument;
  preview: ProjectImportPreview;
};

type WarRoomState = WarRoomDocument & {
  hydrated: boolean;
  projects: ProjectRecord[];
  currentProjectId?: string;
  startMenuOpen: boolean;
  projectSearch: string;
  selectedCategory: NoteCategory;
  historyContextCategory?: NoteCategory;
  activeWarMapViewId: WarMapViewId;
  activeNotebookSurface: NotebookSurfaceId;
  selectedNoteId?: string;
  selectedNodeId?: string;
  selectedNodeIds: string[];
  noteSearch: string;
  noteTypeFilter: CaptureType | "All";
  activityFilter: ActivityFilter;
  currentRoute: string;
  warmapSnapEnabled: boolean;
  warmapViewports: Partial<Record<WarMapViewId, WarMapViewport>>;
  persistenceStatus: PersistenceStatus;
  lastSavedAt?: string;
  dirty: boolean;
  lastError?: string;
  storageNotice?: StoreNotice;
  saveVersion: number;
  uiTheme: UITheme;
  warmapDepthPattern: WarmapDepthPattern;
  pendingProjectImport?: PendingProjectImport;
  setUITheme: (theme: UITheme) => void;
  setWarmapDepthPattern: (pattern: WarmapDepthPattern) => void;
  setCurrentRoute: (route: string) => void;
  setWarmapSnapEnabled: (enabled: boolean) => void;
  setWarmapViewport: (viewId: WarMapViewId, viewport: WarMapViewport) => void;
  hydrate: () => Promise<void>;
  buildFullProjectExport: () => ProjectExportEnvelopeV2;
  buildAiSnapshotExport: () => ProjectExportEnvelopeV2;
  previewProjectImport: (input: {
    filename: string;
    bytes: Uint8Array;
  }) => Promise<ProjectImportPreview>;
  commitProjectImport: (
    resolution: ProjectImportResolution,
  ) => Promise<ImportProjectResult>;
  clearProjectImportPreview: () => void;
  exportDocument: () => string;
  exportAuditLog: (format: "json" | "csv") => string;
  openProject: (projectId: string) => Promise<void>;
  createProject: (
    input?: Partial<Pick<Project, "name" | "description" | "stage">>,
  ) => Promise<void>;
  duplicateProject: (projectId: string) => Promise<void>;
  importProjectFromJson: (content: string) => Promise<ImportProjectResult>;
  deleteProject: (projectId: string) => Promise<void>;
  renameProject: (
    projectId: string,
    patch: Partial<Pick<Project, "name" | "description" | "stage">>,
  ) => Promise<void>;
  returnToStartMenu: () => void;
  setProjectSearch: (value: string) => void;
  resetProject: () => void;
  resizePanel: (panelId: PanelId, size: number) => void;
  hidePanel: (panelId: PanelId) => void;
  restorePanel: (panelId: PanelId) => void;
  setFullscreenPanel: (panelId?: PanelId) => void;
  setExpandedPanel: (panelId?: PanelId) => void;
  setNodeDetailMode: (mode: NodeDetailMode) => void;
  resetLayout: () => void;
  selectNode: (id?: string) => void;
  setSelectedNodes: (ids: string[]) => void;
  setActiveWarMapView: (viewId: WarMapViewId) => void;
  openNotebookCategory: (category: NoteCategory) => void;
  setSelectedCategory: (category: NoteCategory) => void;
  setActiveNotebookSurface: (surface: NotebookSurfaceId) => void;
  setSelectedNote: (id?: string) => void;
  setNoteSearch: (value: string) => void;
  setNoteTypeFilter: (value: CaptureType | "All") => void;
  setActivityFilter: (value: ActivityFilter) => void;
  createCheckpoint: (label: string, milestone?: HistoryMilestoneKind) => string;
  restoreCheckpoint: (id: string) => void;
  restoreDeletedItem: (eventId: string) => void;
  previewCheckpoint: (id: string) => WarRoomDocument["historyCheckpoints"][number]["snapshot"] | undefined;
  updateProject: (
    patch: Partial<
      Pick<Project, "name" | "description" | "stage" | "progress">
    >,
  ) => void;
  quickCapture: (body: string, type: CaptureType) => void;
  addNote: (
    input: Partial<Note> & Pick<Note, "title" | "body" | "category">,
  ) => string;
  updateNote: (id: string, patch: Partial<Note>) => void;
  deleteNote: (id: string) => void;
  addTask: (input: Partial<Task> & Pick<Task, "title">) => void;
  updateTask: (id: string, patch: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  moveTask: (
    id: string,
    patch: Pick<Partial<Task>, "status" | "assignedRoleId" | "sortOrder">,
  ) => void;
  setTaskAgentPacket: (
    id: string,
    patch: Pick<
      Partial<Task>,
      | "agentObjective"
      | "agentContext"
      | "acceptanceCriteria"
      | "filesHint"
      | "riskLevel"
      | "estimate"
    >,
  ) => void;
  markTaskBlocked: (id: string, reason: string) => void;
  markTaskAgentReady: (id: string, ready: boolean) => void;
  addDecision: (input: Partial<Decision> & Pick<Decision, "title">) => void;
  updateDecision: (id: string, patch: Partial<Decision>) => void;
  deleteDecision: (id: string) => void;
  addApiRequirement: (
    input: Partial<ApiRequirement> & Pick<ApiRequirement, "name">,
  ) => string;
  updateApiRequirement: (id: string, patch: Partial<ApiRequirement>) => void;
  deleteApiRequirement: (id: string) => void;
  acceptApiSuggestion: (suggestion: ApiRequirementSuggestion) => string;
  linkApiRequirementToNode: (apiId: string, nodeId: string) => void;
  unlinkApiRequirementFromNode: (apiId: string, nodeId: string) => void;
  addApiResearchItem: (
    input: Partial<ApiResearchItem> & Pick<ApiResearchItem, "title">,
  ) => string;
  updateApiResearchItem: (id: string, patch: Partial<ApiResearchItem>) => void;
  deleteApiResearchItem: (id: string) => void;
  addFrontendScreen: (
    input: Partial<FrontendScreen> & Pick<FrontendScreen, "name">,
  ) => string;
  updateFrontendScreen: (id: string, patch: Partial<FrontendScreen>) => void;
  deleteFrontendScreen: (id: string) => void;
  addFrontendFlow: (
    input: Partial<FrontendFlow> & Pick<FrontendFlow, "name">,
  ) => string;
  updateFrontendFlow: (id: string, patch: Partial<FrontendFlow>) => void;
  deleteFrontendFlow: (id: string) => void;
  addFrontendComponent: (
    input: Partial<FrontendComponent> & Pick<FrontendComponent, "name">,
  ) => string;
  updateFrontendComponent: (
    id: string,
    patch: Partial<FrontendComponent>,
  ) => void;
  deleteFrontendComponent: (id: string) => void;
  addFrontendState: (
    input: Partial<FrontendStateDefinition> &
      Pick<FrontendStateDefinition, "name">,
  ) => string;
  updateFrontendState: (
    id: string,
    patch: Partial<FrontendStateDefinition>,
  ) => void;
  deleteFrontendState: (id: string) => void;
  addFrontendVisualSystemItem: (
    input: Partial<FrontendVisualSystemItem> &
      Pick<FrontendVisualSystemItem, "name">,
  ) => string;
  updateFrontendVisualSystemItem: (
    id: string,
    patch: Partial<FrontendVisualSystemItem>,
  ) => void;
  deleteFrontendVisualSystemItem: (id: string) => void;
  addFrontendAccessibilityCheck: (
    input: Partial<FrontendAccessibilityCheck> &
      Pick<FrontendAccessibilityCheck, "title">,
  ) => string;
  updateFrontendAccessibilityCheck: (
    id: string,
    patch: Partial<FrontendAccessibilityCheck>,
  ) => void;
  deleteFrontendAccessibilityCheck: (id: string) => void;
  addFrontendPerformanceSignal: (
    input: Partial<FrontendPerformanceSignal> &
      Pick<FrontendPerformanceSignal, "title">,
  ) => string;
  updateFrontendPerformanceSignal: (
    id: string,
    patch: Partial<FrontendPerformanceSignal>,
  ) => void;
  deleteFrontendPerformanceSignal: (id: string) => void;
  acceptFrontendSuggestion: (suggestion: FrontendSuggestion) => string;
  addBackendHostingRequirement: (
    input: Partial<BackendHostingRequirement> &
      Pick<BackendHostingRequirement, "title">,
  ) => string;
  updateBackendHostingRequirement: (
    id: string,
    patch: Partial<BackendHostingRequirement>,
  ) => void;
  deleteBackendHostingRequirement: (id: string) => void;
  addBackendProviderEstimate: (
    input: Partial<BackendProviderEstimate> &
      Pick<BackendProviderEstimate, "provider" | "costArea">,
  ) => string;
  updateBackendProviderEstimate: (
    id: string,
    patch: Partial<BackendProviderEstimate>,
  ) => void;
  deleteBackendProviderEstimate: (id: string) => void;
  addBackendSecurityCheck: (
    input: Partial<BackendSecurityCheck> &
      Pick<BackendSecurityCheck, "title">,
  ) => string;
  updateBackendSecurityCheck: (
    id: string,
    patch: Partial<BackendSecurityCheck>,
  ) => void;
  deleteBackendSecurityCheck: (id: string) => void;
  addBackendStorageProfile: (
    input: Partial<BackendStorageProfile> &
      Pick<BackendStorageProfile, "label">,
  ) => string;
  updateBackendStorageProfile: (
    id: string,
    patch: Partial<BackendStorageProfile>,
  ) => void;
  deleteBackendStorageProfile: (id: string) => void;
  addBackendUsageSnapshot: (
    input?: Partial<BackendUsageSnapshot>,
  ) => string;
  updateBackendUsageSnapshot: (
    id: string,
    patch: Partial<BackendUsageSnapshot>,
  ) => void;
  deleteBackendUsageSnapshot: (id: string) => void;
  addBackendReliabilitySignal: (
    input: Partial<BackendReliabilitySignal> &
      Pick<BackendReliabilitySignal, "title">,
  ) => string;
  updateBackendReliabilitySignal: (
    id: string,
    patch: Partial<BackendReliabilitySignal>,
  ) => void;
  deleteBackendReliabilitySignal: (id: string) => void;
  updateRole: (id: string, patch: Partial<PlanningRole>) => void;
  addNode: (input?: Partial<WarMapNode>) => void;
  setNodeParent: (id: string, parentNodeId?: string) => void;
  updateNode: (id: string, patch: Partial<WarMapNode>) => void;
  deleteNode: (id: string) => void;
  setNodePosition: (id: string, position: { x: number; y: number }) => void;
  addEdge: (
    source: string,
    target: string,
    sourceHandle?: string,
    targetHandle?: string,
    waypoints?: WarMapEdge["waypoints"],
  ) => void;
  pasteNodes: (input: {
    nodes: WarMapNode[];
    edges: WarMapEdge[];
    targetViewId?: WarMapViewId;
    offset?: { x: number; y: number };
  }) => string[];
  deleteEdge: (id: string) => void;
  pushHistory: () => void;
  undo: () => void;
  redo: () => void;
  undoStack: Array<{ nodes: WarMapNode[]; edges: WarMapEdge[] }>;
  redoStack: Array<{ nodes: WarMapNode[]; edges: WarMapEdge[] }>;
  linkNoteToNode: (noteId: string, nodeId: string) => void;
  unlinkNoteFromNode: (noteId: string, nodeId: string) => void;
  linkNoteToTask: (noteId: string, taskId: string) => void;
  unlinkNoteFromTask: (noteId: string, taskId: string) => void;
  linkNoteToDecision: (noteId: string, decisionId: string) => void;
  unlinkNoteFromDecision: (noteId: string, decisionId: string) => void;
};

function cloneStarter(): WarRoomDocument {
  return normalizeDocument(structuredClone(starterDocument));
}

function resetUiState() {
  return {
    selectedCategory: defaultWorkspaceSession.selectedCategory,
    historyContextCategory: undefined,
    activeWarMapViewId: defaultWorkspaceSession.activeWarMapViewId,
    activeNotebookSurface: defaultWorkspaceSession.activeNotebookSurface,
    selectedNoteId: undefined,
    selectedNodeId: undefined,
    selectedNodeIds: [],
    noteSearch: defaultWorkspaceSession.noteSearch,
    noteTypeFilter: defaultWorkspaceSession.noteTypeFilter,
    activityFilter: defaultWorkspaceSession.activityFilter,
    currentRoute: defaultWorkspaceSession.route,
    warmapSnapEnabled: defaultWorkspaceSession.warmapSnapEnabled,
    warmapViewports: defaultWorkspaceSession.warmapViewports,
    undoStack: [] as Array<{ nodes: WarMapNode[]; edges: WarMapEdge[] }>,
    redoStack: [] as Array<{ nodes: WarMapNode[]; edges: WarMapEdge[] }>,
  };
}

function uiStateFromDocument(document: WarRoomDocument) {
  const session = document.workspaceSession;
  return {
    selectedCategory: session.selectedCategory,
    historyContextCategory: undefined,
    activeWarMapViewId: session.activeWarMapViewId,
    activeNotebookSurface: session.activeNotebookSurface,
    selectedNoteId: document.notes.some((note) => note.id === session.selectedNoteId)
      ? session.selectedNoteId
      : undefined,
    selectedNodeId: document.nodes.some((node) => node.id === session.selectedNodeId)
      ? session.selectedNodeId
      : undefined,
    selectedNodeIds: [],
    noteSearch: session.noteSearch,
    noteTypeFilter: session.noteTypeFilter,
    activityFilter: session.activityFilter,
    currentRoute: session.route,
    uiTheme: session.uiTheme,
    warmapDepthPattern: session.warmapDepthPattern,
    warmapSnapEnabled: session.warmapSnapEnabled,
    warmapViewports: session.warmapViewports,
    undoStack: [] as Array<{ nodes: WarMapNode[]; edges: WarMapEdge[] }>,
    redoStack: [] as Array<{ nodes: WarMapNode[]; edges: WarMapEdge[] }>,
  };
}

function resetPersistenceState() {
  return {
    persistenceStatus: "idle" as PersistenceStatus,
    lastSavedAt: undefined,
    dirty: false,
    lastError: undefined,
    storageNotice: undefined,
    saveVersion: 0,
  };
}

function projectRecordFromDocument(
  document: WarRoomDocument,
  lastOpenedAt: string,
): ProjectRecord {
  return {
    ...document.project,
    lastOpenedAt,
  };
}

function sortProjects(projects: ProjectRecord[]) {
  return [...projects].sort((a, b) => {
    const lastOpened = Date.parse(b.lastOpenedAt) - Date.parse(a.lastOpenedAt);
    if (lastOpened !== 0) return lastOpened;
    return Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
  });
}

function normalizeProjectIndex(index: ProjectIndex): ProjectIndex {
  const projects = sortProjects(index.projects);
  const recentProjectId =
    index.recentProjectId &&
    projects.some((project) => project.id === index.recentProjectId)
      ? index.recentProjectId
      : projects[0]?.id;
  return { version: 1, projects, recentProjectId };
}

function emptyProjectIndex(): ProjectIndex {
  return { version: 1, projects: [], recentProjectId: undefined };
}

function uniqueIds(ids: string[]) {
  return Array.from(new Set(ids.filter(Boolean)));
}

function defaultApiEnvironments(
  secretName = "",
  estimatedMonthlyCost = 0,
): ApiEnvironmentRecord[] {
  return [
    {
      environment: "Local",
      enabled: true,
      configStatus: "Needed",
      secretName,
      secretStatus: "Unknown",
      healthStatus: "Unknown",
      quotaStatus: "Unknown",
      expectedMonthlyCost: 0,
      notes: "",
    },
    {
      environment: "Staging",
      enabled: false,
      configStatus: "Needed",
      secretName,
      secretStatus: "Unknown",
      healthStatus: "Unknown",
      quotaStatus: "Unknown",
      expectedMonthlyCost: 0,
      notes: "",
    },
    {
      environment: "Production",
      enabled: false,
      configStatus: "Needed",
      secretName,
      secretStatus: "Unknown",
      healthStatus: "Unknown",
      quotaStatus: "Unknown",
      expectedMonthlyCost: estimatedMonthlyCost,
      notes: "",
    },
  ];
}

function normalizeApiEnvironments(
  environments: ApiEnvironmentRecord[] | undefined,
  secretName: string,
  estimatedMonthlyCost: number,
): ApiEnvironmentRecord[] {
  const existing = new Map(
    (environments ?? []).map((environment) => [
      environment.environment,
      environment,
    ]),
  );
  return defaultApiEnvironments(secretName, estimatedMonthlyCost).map(
    (fallback) => ({ ...fallback, ...existing.get(fallback.environment) }),
  );
}

function defaultProviderComparison(
  requirement: Pick<
    ApiRequirement,
    "name" | "billingModel" | "estimatedMonthlyCost"
  >,
): ApiProviderComparison {
  return {
    id: uid("api_provider"),
    providerName: requirement.name,
    billingModel: requirement.billingModel || "Usage based",
    freeTier: "",
    usageAssumptions: "",
    supportPlan: "",
    egressNotes: "",
    low: requirement.estimatedMonthlyCost.low,
    expected: requirement.estimatedMonthlyCost.expected,
    high: requirement.estimatedMonthlyCost.high,
    recommended: true,
    recommendationReason: "",
  };
}

function normalizeApiRequirement(requirement: ApiRequirement): ApiRequirement {
  const environments = normalizeApiEnvironments(
    requirement.environments,
    requirement.keyName,
    requirement.estimatedMonthlyCost.expected,
  );
  const providerComparisons = requirement.providerComparisons?.length
    ? requirement.providerComparisons
    : [defaultProviderComparison(requirement)];
  return {
    ...requirement,
    environments,
    providerComparisons,
    ownerRoleId: requirement.ownerRoleId ?? "",
    linkedTaskIds: requirement.linkedTaskIds ?? [],
    linkedDecisionIds: requirement.linkedDecisionIds ?? [],
    reviewCadence: requirement.reviewCadence ?? "Monthly",
    operationalStatus: requirement.operationalStatus ?? "Unknown",
    quotaNotes: requirement.quotaNotes ?? "",
    webhookStatus: requirement.webhookStatus ?? "Unknown",
  };
}

export function parseStoredProjectIndex(raw: string): ProjectIndex | undefined {
  try {
    const parsed = projectIndexSchema.safeParse(JSON.parse(raw));
    return parsed.success ? normalizeProjectIndex(parsed.data) : undefined;
  } catch {
    return undefined;
  }
}

export function parseStoredDocument(raw: string): WarRoomDocument | undefined {
  try {
    const parsed = documentSchema.safeParse(JSON.parse(raw));
    return parsed.success ? normalizeDocument(parsed.data) : undefined;
  } catch {
    return undefined;
  }
}

export function parseProjectImport(content: string):
  | { ok: true; document: WarRoomDocument }
  | { ok: false; error: string } {
  try {
    const parsed = parseProjectJsonImport("import.json", content);
    if (parsed.preview.errors.length) {
      return {
        ok: false,
        error: `Import failed: ${parsed.preview.errors[0]}`,
      };
    }
    return { ok: true, document: normalizeDocument(parsed.document) };
  } catch {
    try {
      JSON.parse(content);
    } catch {
      return {
        ok: false,
        error: "Import failed: the selected file is not valid JSON.",
      };
    }
    return {
      ok: false,
      error: "Import failed: JSON does not match the WarRoom project schema.",
    };
  }
}

function withProjectRecord(
  index: ProjectIndex,
  record: ProjectRecord,
): ProjectIndex {
  return normalizeProjectIndex({
    version: 1,
    recentProjectId: record.id,
    projects: [
      record,
      ...index.projects.filter((project) => project.id !== record.id),
    ],
  });
}

function persistenceErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message) return error.message;
  if (error instanceof Event) {
    const eventType = error.type?.trim();
    return eventType
      ? `${fallback} (${eventType} event)`
      : fallback;
  }
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof (error as { message?: unknown }).message === "string" &&
    (error as { message: string }).message
  ) {
    return (error as { message: string }).message;
  }
  if (typeof error === "string" && error) return error;
  return fallback;
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, message: string) {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error(message));
    }, timeoutMs);

    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        window.clearTimeout(timer);
        reject(error);
      },
    );
  });
}

export async function persistWithRetry(
  operation: () => Promise<void>,
  context: string,
): Promise<PersistenceResult> {
  if (typeof window === "undefined") return { ok: true, savedAt: nowIso() };

  let lastError = context;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      await operation();
      return { ok: true, savedAt: nowIso() };
    } catch (error) {
      lastError = persistenceErrorMessage(error, context);
      console.error(context, error);
    }
  }

  return { ok: false, error: lastError };
}

async function persistProjectIndex(
  index: ProjectIndex,
): Promise<PersistenceResult> {
  return persistWithRetry(async () => {
    await saveRawProjectIndex(
      projectIndexKey,
      JSON.stringify(normalizeProjectIndex(index)),
    );
  }, "Failed to persist project index");
}

async function persistProjectDocument(
  projectId: string,
  document: WarRoomDocument,
): Promise<PersistenceResult> {
  return persistWithRetry(async () => {
    await saveRawProjectDocument(
      projectDocumentKey(projectId),
      projectId,
      JSON.stringify(document),
    );
  }, "Failed to persist WarRoom project");
}

async function persistProjectSnapshot(
  projectId: string,
  document: WarRoomDocument,
  index: ProjectIndex,
): Promise<PersistenceResult> {
  return persistWithRetry(async () => {
    await saveRawProjectDocument(
      projectDocumentKey(projectId),
      projectId,
      JSON.stringify(document),
    );
    await saveRawProjectIndex(
      projectIndexKey,
      JSON.stringify(normalizeProjectIndex(index)),
    );
  }, "Failed to persist project data");
}

function persistenceSuccessPatch(savedAt: string) {
  return {
    persistenceStatus: "saved" as PersistenceStatus,
    lastSavedAt: savedAt,
    dirty: false,
    lastError: undefined,
  };
}

function persistenceFailurePatch(error: string) {
  return {
    persistenceStatus: "error" as PersistenceStatus,
    dirty: true,
    lastError: error,
  };
}

export function persistencePatchForResult(
  currentVersion: number,
  resultVersion: number,
  result: PersistenceResult,
) {
  if (currentVersion !== resultVersion) return {};
  return result.ok
    ? persistenceSuccessPatch(result.savedAt)
    : persistenceFailurePatch(result.error);
}

function persistencePatchForSettledResult(result: PersistenceResult) {
  return result.ok
    ? persistenceSuccessPatch(result.savedAt)
    : persistenceFailurePatch(result.error);
}

function toDocument(state: WarRoomState): WarRoomDocument {
  return {
    version: 1,
    project: state.project,
    warMapViews: state.warMapViews,
    notes: state.notes,
    nodes: state.nodes,
    edges: state.edges,
    tasks: state.tasks,
    decisions: state.decisions,
    apiRequirements: state.apiRequirements,
    apiResearchItems: state.apiResearchItems,
    frontendScreens: state.frontendScreens,
    frontendFlows: state.frontendFlows,
    frontendComponents: state.frontendComponents,
    frontendStates: state.frontendStates,
    frontendVisualSystemItems: state.frontendVisualSystemItems,
    frontendAccessibilityChecks: state.frontendAccessibilityChecks,
    frontendPerformanceSignals: state.frontendPerformanceSignals,
    backendHostingRequirements: state.backendHostingRequirements,
    backendProviderEstimates: state.backendProviderEstimates,
    backendSecurityChecks: state.backendSecurityChecks,
    backendStorageProfiles: state.backendStorageProfiles,
    backendUsageSnapshots: state.backendUsageSnapshots,
    backendReliabilitySignals: state.backendReliabilitySignals,
    activities: state.activities,
    historyCheckpoints: state.historyCheckpoints,
    recycleBin: state.recycleBin,
    roles: state.roles,
    layout: state.layout,
    workspaceSession: {
      route: state.currentRoute,
      selectedCategory: state.selectedCategory,
      activeWarMapViewId: state.activeWarMapViewId,
      activeNotebookSurface: state.activeNotebookSurface,
      selectedNoteId: state.selectedNoteId,
      selectedNodeId: state.selectedNodeId,
      noteSearch: state.noteSearch,
      noteTypeFilter: state.noteTypeFilter,
      activityFilter: state.activityFilter,
      uiTheme: state.uiTheme,
      warmapDepthPattern: state.warmapDepthPattern,
      warmapSnapEnabled: state.warmapSnapEnabled,
      warmapViewports: state.warmapViewports,
    },
  };
}

export function normalizeDocument(document: WarRoomDocument): WarRoomDocument {
  const viewsById = new Map([
    ...defaultWarMapViews.map((view) => [view.id, view] as const),
    ...document.warMapViews.map((view) => [view.id, view] as const),
  ]);
  const warMapViews = defaultWarMapViews.map(
    (view) => viewsById.get(view.id) ?? view,
  );

  const normalizedNodes = document.nodes.map((node) => ({
    ...node,
    viewId: node.viewId ?? ("overview" as WarMapViewId),
    size: normalizeNodeSize(node.size),
  }));

  const notes = document.notes.map((note) => {
    if (note.interfaceFacet) return note;
    if (note.category === "Design Notes") {
      return { ...note, interfaceFacet: "Visual system" as const };
    }
    if (note.category === "Frontend") {
      const text = `${note.title} ${note.body} ${note.tags.join(" ")}`.toLowerCase();
      return {
        ...note,
        interfaceFacet: text.includes("?") || text.includes("question")
          ? "Question" as const
          : "Implementation" as const,
      };
    }
    return note;
  });

  return {
    ...document,
    warMapViews,
    notes,
    nodes: normalizedNodes,
    edges: document.edges.map((edge) => ({
      ...edge,
      viewId: edge.viewId ?? ("overview" as WarMapViewId),
    })),
    apiRequirements: document.apiRequirements.map(normalizeApiRequirement),
    activities: document.activities.map((event, index, events) => ({
      ...event,
      eventKind: eventKindFromLegacy(event),
      source: event.source ?? "Manual",
      impact: event.impact ?? "Low",
      sessionId:
        event.sessionId ??
        sessionIdFor(event.timestamp, events[index + 1]),
      entities:
        event.entities ??
        (event.relatedObjectId
          ? [
              {
                kind:
                  eventKindFromLegacy(event) === "Note"
                    ? "note"
                    : eventKindFromLegacy(event) === "Task"
                      ? "task"
                      : eventKindFromLegacy(event) === "Decision"
                        ? "decision"
                        : eventKindFromLegacy(event) === "WarMap"
                          ? "node"
                          : "project",
                id: event.relatedObjectId,
                label: event.title,
              },
            ]
          : []),
    })),
    historyCheckpoints: document.historyCheckpoints ?? [],
    recycleBin: document.recycleBin ?? [],
    workspaceSession: {
      ...defaultWorkspaceSession,
      ...(document.workspaceSession ?? {}),
    },
  };
}

function appendActivity(
  document: WarRoomDocument,
  activity: Omit<ActivityEvent, "id" | "timestamp">,
): WarRoomDocument {
  const timestamp = nowIso();
  const previous = document.activities[0];
  const eventKind = activity.eventKind ?? eventKindForActivityType(activity.type);
  const canCoalesce =
    Boolean(activity.coalesceKey) &&
    previous?.coalesceKey === activity.coalesceKey &&
    Date.parse(timestamp) - Date.parse(previous.timestamp) <= 5 * 60 * 1000;

  if (canCoalesce && previous) {
    const merged: ActivityEvent = {
      ...previous,
      ...activity,
      id: previous.id,
      timestamp,
      startedAt: previous.startedAt ?? previous.timestamp,
      sessionId: previous.sessionId,
      before: previous.before ?? activity.before,
      after: activity.after ?? previous.after,
      changeCount: (previous.changeCount ?? 1) + 1,
      summary: summarizePatch(
        auditLabel(eventKind),
        previous.before ?? {},
        activity.after ?? previous.after ?? {},
      ),
    };
    return {
      ...document,
      activities: [merged, ...document.activities.slice(1)],
      project: { ...document.project, updatedAt: timestamp },
    };
  }

  const event: ActivityEvent = {
    id: uid("activity"),
    timestamp,
    eventKind,
    source: "Manual",
    impact: "Low",
    sessionId: sessionIdFor(timestamp, previous),
    startedAt: timestamp,
    changeCount: 1,
    ...activity,
  };
  return {
    ...document,
    activities: [event, ...document.activities].slice(0, 500),
    project: { ...document.project, updatedAt: timestamp },
  };
}

function auditLabel(kind: AuditEventKind) {
  if (kind === "WarMap") return "WarMap node";
  if (kind === "Import/Export") return "Project";
  return kind;
}

function eventKindForActivityType(type: ActivityEvent["type"]): AuditEventKind {
  if (type === "Notes" || type === "Research") return "Note";
  if (type === "Tasks" || type === "Bugs") return "Task";
  if (type === "Decisions") return "Decision";
  if (type === "WarMap changes") return "WarMap";
  return "Import/Export";
}

function milestoneLabel(milestone: HistoryMilestoneKind) {
  if (milestone === "planning-review") return "planning review";
  return milestone;
}

function snapshotCounts(snapshot: Pick<WarRoomDocument, "notes" | "tasks" | "decisions" | "nodes" | "edges">) {
  return {
    notes: snapshot.notes.length,
    tasks: snapshot.tasks.length,
    decisions: snapshot.decisions.length,
    nodes: snapshot.nodes.length,
    edges: snapshot.edges.length,
  };
}

const auditFieldNames = [
  "title",
  "body",
  "description",
  "comments",
  "summary",
  "reason",
  "alternatives",
  "status",
  "priority",
  "category",
  "type",
  "tags",
  "important",
  "assignedRoleId",
  "agentObjective",
  "agentContext",
  "acceptanceCriteria",
  "filesHint",
  "riskLevel",
  "estimate",
  "linkedNodeId",
  "linkedNodeIds",
  "linkedNoteIds",
  "linkedTaskIds",
  "linkedDecisionIds",
  "parentNodeId",
  "position",
  "color",
  "shape",
  "size",
] as const;

function auditFields(value: object) {
  const record = value as Record<string, unknown>;
  return Object.fromEntries(
    auditFieldNames
      .filter((key) => Object.prototype.hasOwnProperty.call(record, key))
      .map((key) => [key, structuredClone(record[key])]),
  );
}

function summarizePatch(label: string, before: object, after: object) {
  const previous = auditFields(before);
  const next = auditFields(after);
  const changed = Object.keys(next).filter(
    (key) => JSON.stringify(previous[key]) !== JSON.stringify(next[key]),
  );
  const preferred = ["status", "priority", "assignedRoleId", "title", "category"];
  const key = preferred.find((candidate) => changed.includes(candidate)) ?? changed[0];
  if (!key) return `${label} details saved`;
  const from = previous[key];
  const to = next[key];
  if (typeof from === "string" && typeof to === "string") {
    return `${key}: ${from || "empty"} -> ${to || "empty"}`;
  }
  return `${label} ${key} changed`;
}

function scheduleProjectPersistence(
  projectId: string,
  document: WarRoomDocument,
  index: ProjectIndex,
  saveVersion: number,
) {
  void persistProjectSnapshot(projectId, document, index)
    .then((result) => {
      useWarRoomStore.setState((state) =>
        persistencePatchForResult(state.saveVersion, saveVersion, result),
      );
    })
    .catch((error: unknown) => {
      useWarRoomStore.setState((state) =>
        persistencePatchForResult(state.saveVersion, saveVersion, {
          ok: false,
          error: persistenceErrorMessage(
            error,
            "Failed to persist project data",
          ),
        }),
      );
    });
}

function persistActiveProject(
  state: WarRoomState,
  document: WarRoomDocument,
): Partial<
  Pick<
    WarRoomState,
    "projects" | "persistenceStatus" | "dirty" | "lastError" | "saveVersion"
  >
> {
  if (!state.currentProjectId) return {};
  const existing = state.projects.find(
    (project) => project.id === state.currentProjectId,
  );
  const record = projectRecordFromDocument(
    document,
    existing?.lastOpenedAt ?? document.project.updatedAt,
  );
  const index = withProjectRecord(
    {
      version: 1,
      projects: state.projects,
      recentProjectId: state.currentProjectId,
    },
    record,
  );
  const saveVersion = state.saveVersion + 1;
  scheduleProjectPersistence(
    state.currentProjectId,
    document,
    index,
    saveVersion,
  );
  return {
    projects: index.projects,
    persistenceStatus: "saving",
    dirty: true,
    lastError: undefined,
    saveVersion,
  };
}

function saveMutation(
  state: WarRoomState,
  mutate: (document: WarRoomDocument) => WarRoomDocument,
): Partial<WarRoomState> {
  const next = mutate(toDocument(state));
  return { ...next, ...persistActiveProject(state, next) };
}

function saveWorkspaceState(
  state: WarRoomState,
  patch: Partial<
    Pick<
      WarRoomState,
      | "selectedCategory"
      | "activeWarMapViewId"
      | "activeNotebookSurface"
      | "selectedNoteId"
      | "selectedNodeId"
      | "noteSearch"
      | "noteTypeFilter"
      | "activityFilter"
      | "currentRoute"
      | "uiTheme"
      | "warmapDepthPattern"
      | "warmapSnapEnabled"
      | "warmapViewports"
    >
  >,
): Partial<WarRoomState> {
  const nextState = { ...state, ...patch };
  const document = toDocument(nextState);
  return {
    ...patch,
    workspaceSession: document.workspaceSession,
    ...persistActiveProject(state, document),
  };
}

function apiRequirementMatchesSuggestion(
  requirement: ApiRequirement,
  suggestion: ApiRequirementSuggestion,
) {
  const requirementName = requirement.name.trim().toLowerCase();
  const suggestionName = suggestion.name.trim().toLowerCase();
  const requirementKey = requirement.keyName.trim().toLowerCase();
  const suggestionKey = suggestion.keyName.trim().toLowerCase();
  const sharedNode = requirement.linkedNodeIds.some((nodeId) =>
    suggestion.linkedNodeIds.includes(nodeId),
  );

  return (
    requirementName === suggestionName ||
    (!!requirementKey && requirementKey === suggestionKey) ||
    (requirement.category.trim().toLowerCase() ===
      suggestion.category.trim().toLowerCase() &&
      sharedNode)
  );
}

function saveWithHistory(
  state: WarRoomState,
  mutate: (document: WarRoomDocument) => WarRoomDocument,
): Partial<WarRoomState> {
  const snapshot = { nodes: state.nodes, edges: state.edges };
  const next = mutate(toDocument(state));
  const projectPatch = persistActiveProject(state, next);
  return {
    ...next,
    ...projectPatch,
    undoStack: [...state.undoStack, snapshot].slice(-50),
    redoStack: [],
  };
}

function saveLayout(
  state: WarRoomState,
  patch: Partial<WarRoomDocument["layout"]>,
): Partial<WarRoomState> {
  const nextLayout = { ...state.layout, ...patch };
  const next = appendActivity(
    {
      ...toDocument(state),
      layout: nextLayout,
      project: { ...state.project, updatedAt: nowIso() },
    },
    {
      type: "Versions",
      eventKind: "Layout",
      source: "System",
      coalesceKey: "layout:workspace",
      title: "Updated workspace layout",
      description: "Panel arrangement changed",
      summary: "Workspace panel sizes or visibility changed",
      entities: [{ kind: "layout", id: "workspace", label: "Workspace layout" }],
      before: structuredClone(state.layout) as unknown as Record<string, unknown>,
      after: structuredClone(nextLayout) as unknown as Record<string, unknown>,
    },
  );
  return {
    ...next,
    ...persistActiveProject(state, next),
  };
}

function clampPanelSize(panelId: PanelId, size: number) {
  const panel = defaultWorkspaceLayout.panels[panelId];
  return Math.min(panel.maxSize, Math.max(panel.minSize, Math.round(size)));
}

function newProjectDocument(
  input?: Partial<Pick<Project, "name" | "description" | "stage">>,
) {
  const now = nowIso();
  const document = cloneStarter();
  const id = uid("project");
  return {
    ...document,
    project: {
      ...document.project,
      id,
      name: input?.name?.trim() || "Untitled Dev WarRoom",
      description:
        input?.description?.trim() ||
        "A manual planning board for turning a software idea into structured work.",
      stage: input?.stage?.trim() || "Planning",
      progress: 0,
      createdAt: now,
      updatedAt: now,
    },
  };
}

export function fallbackProjectDocument(record: ProjectRecord): WarRoomDocument {
  const document = cloneStarter();
  return {
    ...document,
    project: {
      ...document.project,
      id: record.id,
      name: record.name,
      description: record.description,
      stage: record.stage,
      progress: record.progress,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
    },
  };
}

export function documentFromStoredRaw(
  record: ProjectRecord,
  raw: string | null,
): LoadProjectDocumentResult {
  if (raw === null) return { document: fallbackProjectDocument(record) };

  const document = parseStoredDocument(raw);
  if (document) return { document };

  return {
    document: fallbackProjectDocument(record),
    warning: `Could not read stored project data for "${record.name}". A starter copy was opened instead.`,
  };
}

async function loadProjectDocument(
  record: ProjectRecord,
): Promise<LoadProjectDocumentResult> {
  try {
    const raw = await loadRawProjectDocument(
      projectDocumentKey(record.id),
      record.id,
    );
    return documentFromStoredRaw(record, raw);
  } catch (error) {
    return {
      document: fallbackProjectDocument(record),
      warning: persistenceErrorMessage(
        error,
        `Could not load stored project data for "${record.name}". A starter copy was opened instead.`,
      ),
    };
  }
}

async function loadOrMigrateProjectIndex(): Promise<LoadProjectIndexResult> {
  let rawIndex: string | null;
  try {
    rawIndex = await loadRawProjectIndex(projectIndexKey);
  } catch (error) {
    return {
      index: emptyProjectIndex(),
      warning: persistenceErrorMessage(
        error,
        "Could not load the project list. The start menu was opened empty.",
      ),
    };
  }

  if (rawIndex) {
    const index = parseStoredProjectIndex(rawIndex);
    if (index) return { index };
    return {
      index: emptyProjectIndex(),
      warning: "Could not read the stored project list. Import a backup or create a new project.",
    };
  }

  const legacyRaw = await loadRawDocument(legacyStorageKey);
  if (!legacyRaw) return { index: emptyProjectIndex() };

  try {
    const parsed = documentSchema.safeParse(JSON.parse(legacyRaw));
    if (!parsed.success) {
      return {
        index: emptyProjectIndex(),
        warning: "Legacy project data did not match the WarRoom project schema.",
      };
    }
    const document = normalizeDocument(parsed.data);
    const now = nowIso();
    const projectId = document.project.id || uid("project");
    const migratedDocument = {
      ...document,
      project: { ...document.project, id: projectId },
    };
    const record = projectRecordFromDocument(migratedDocument, now);
    const index = normalizeProjectIndex({
      version: 1,
      projects: [record],
      recentProjectId: record.id,
    });
    await persistProjectDocument(record.id, migratedDocument);
    await persistProjectIndex(index);
    return { index };
  } catch (error) {
    return {
      index: emptyProjectIndex(),
      warning: persistenceErrorMessage(
        error,
        "Could not migrate the legacy project data.",
      ),
    };
  }
}

function titleFromBody(body: string) {
  const firstLine = body.trim().split(/\r?\n/)[0] ?? "Untitled";
  return firstLine.length > 58 ? `${firstLine.slice(0, 55)}...` : firstLine;
}

function defaultCategoryFor(type: CaptureType): NoteCategory {
  if (type === "Bug") return "Bugs";
  if (type === "Decision") return "Decisions";
  if (type === "Architecture item") return "Backend";
  if (type === "Research item") return "Research";
  if (type === "Feature") return "Product Vision";
  return "Original Idea";
}

function formatCostDescription(value: number) {
  return `$${Math.round(value)}/mo`;
}

function backendBaseRecord(input: {
  id: string;
  status?: BackendHostingRequirement["status"];
  sourceType?: BackendHostingRequirement["sourceType"];
  lastUpdatedAt?: string;
  linkedNodeIds?: string[];
  evidenceUrl?: string;
  environment?: BackendHostingRequirement["environment"];
  notes?: string;
  createdAt: string;
}) {
  return {
    id: input.id,
    status: input.status ?? "Planned",
    sourceType: input.sourceType ?? "Manual",
    lastUpdatedAt: input.lastUpdatedAt ?? input.createdAt,
    linkedNodeIds: uniqueIds(input.linkedNodeIds ?? []),
    evidenceUrl: input.evidenceUrl,
    environment: input.environment,
    notes: input.notes ?? "",
    createdAt: input.createdAt,
    updatedAt: input.createdAt,
  };
}

function frontendBaseRecord(input: {
  id: string;
  status?: FrontendStatus;
  sourceType?: FrontendScreen["sourceType"];
  lastUpdatedAt?: string;
  linkedNodeIds?: string[];
  linkedNoteIds?: string[];
  linkedTaskIds?: string[];
  linkedDecisionIds?: string[];
  evidenceUrl?: string;
  notes?: string;
  createdAt: string;
}) {
  return {
    id: input.id,
    status: input.status ?? "Planned",
    sourceType: input.sourceType ?? "Manual",
    lastUpdatedAt: input.lastUpdatedAt ?? input.createdAt,
    linkedNodeIds: uniqueIds(input.linkedNodeIds ?? []),
    linkedNoteIds: uniqueIds(input.linkedNoteIds ?? []),
    linkedTaskIds: uniqueIds(input.linkedTaskIds ?? []),
    linkedDecisionIds: uniqueIds(input.linkedDecisionIds ?? []),
    evidenceUrl: input.evidenceUrl,
    notes: input.notes ?? "",
    createdAt: input.createdAt,
    updatedAt: input.createdAt,
  };
}

function normalizeFrontendLinks<T extends {
  lastUpdatedAt: string;
  updatedAt: string;
  linkedNodeIds: string[];
  linkedNoteIds: string[];
  linkedTaskIds: string[];
  linkedDecisionIds: string[];
}>(item: T, patch: Partial<T>): T {
  return {
    ...item,
    ...patch,
    linkedNodeIds: patch.linkedNodeIds
      ? uniqueIds(patch.linkedNodeIds)
      : item.linkedNodeIds,
    linkedNoteIds: patch.linkedNoteIds
      ? uniqueIds(patch.linkedNoteIds)
      : item.linkedNoteIds,
    linkedTaskIds: patch.linkedTaskIds
      ? uniqueIds(patch.linkedTaskIds)
      : item.linkedTaskIds,
    linkedDecisionIds: patch.linkedDecisionIds
      ? uniqueIds(patch.linkedDecisionIds)
      : item.linkedDecisionIds,
    lastUpdatedAt: nowIso(),
    updatedAt: nowIso(),
  };
}

export const useWarRoomStore = create<WarRoomState>((set, get) => ({
  ...cloneStarter(),
  hydrated: false,
  projects: [],
  currentProjectId: undefined,
  startMenuOpen: false,
  projectSearch: "",
  selectedCategory: "Original Idea",
  activeWarMapViewId: "overview",
  activeNotebookSurface: "WarMap",
  selectedNoteId: undefined,
  selectedNodeId: undefined,
  selectedNodeIds: [],
  noteSearch: "",
  noteTypeFilter: "All",
  activityFilter: "All",
  currentRoute: "/",
  warmapSnapEnabled: true,
  warmapViewports: {},
  ...resetPersistenceState(),
  undoStack: [],
  redoStack: [],
  uiTheme: loadInitialUITheme(),
  warmapDepthPattern: loadInitialWarmapDepthPattern(),
  setUITheme: (theme) => {
    set((state) => saveWorkspaceState(state, { uiTheme: theme }));
    if (typeof window !== "undefined") {
      try { localStorage.setItem(uiThemeKey, theme); } catch {}
    }
  },
  setWarmapDepthPattern: (pattern) => {
    set((state) =>
      saveWorkspaceState(state, { warmapDepthPattern: pattern }),
    );
    if (typeof window !== "undefined") {
      try { localStorage.setItem(warmapDepthPatternKey, pattern); } catch {}
    }
  },
  setCurrentRoute: (route) =>
    set((state) =>
      state.currentRoute === route
        ? {}
        : saveWorkspaceState(state, { currentRoute: route }),
    ),
  setWarmapSnapEnabled: (enabled) =>
    set((state) =>
      saveWorkspaceState(state, { warmapSnapEnabled: enabled }),
    ),
  setWarmapViewport: (viewId, viewport) =>
    set((state) => {
      const current = state.warmapViewports[viewId];
      if (
        current &&
        Math.abs(current.x - viewport.x) < 0.01 &&
        Math.abs(current.y - viewport.y) < 0.01 &&
        Math.abs(current.zoom - viewport.zoom) < 0.0001
      ) {
        return {};
      }
      return saveWorkspaceState(state, {
        warmapViewports: {
          ...state.warmapViewports,
          [viewId]: viewport,
        },
      });
    }),
  hydrate: async () => {
    if (typeof window === "undefined") return;
    if (get().hydrated) return;
    try {
      const indexResult = await withTimeout(
        loadOrMigrateProjectIndex(),
        8000,
        "Timed out while loading project index",
      );
      const index = indexResult.index;
      if (!index.projects.length || !index.recentProjectId) {
        set({
          ...cloneStarter(),
          ...resetUiState(),
          projects: [],
          currentProjectId: undefined,
          startMenuOpen: true,
          hydrated: true,
          ...resetPersistenceState(),
          storageNotice: indexResult.warning
            ? { tone: "error", message: indexResult.warning }
            : undefined,
        });
        return;
      }
      try {
        const record =
          index.projects.find(
            (project) => project.id === index.recentProjectId,
          ) ?? index.projects[0];
        const loaded = await withTimeout(
          loadProjectDocument(record),
          8000,
          `Timed out while loading project \"${record.name}\"`,
        );
        const next = loaded.document;
        const openedAt = nowIso();
        const openedRecord = projectRecordFromDocument(next, openedAt);
        const nextIndex = withProjectRecord(index, openedRecord);
        const persistenceResult = await persistProjectIndex(nextIndex);
        set({
          ...next,
          ...uiStateFromDocument(next),
          ...persistencePatchForSettledResult(persistenceResult),
          projects: nextIndex.projects,
          currentProjectId: openedRecord.id,
          startMenuOpen: false,
          hydrated: true,
          storageNotice: loaded.warning
            ? { tone: "error", message: loaded.warning }
            : indexResult.warning
              ? { tone: "error", message: indexResult.warning }
            : undefined,
        });
      } catch (error) {
        set({
          ...cloneStarter(),
          ...resetUiState(),
          ...resetPersistenceState(),
          projects: index.projects,
          currentProjectId: undefined,
          startMenuOpen: true,
          hydrated: true,
          storageNotice: {
            tone: "error",
            message: persistenceErrorMessage(
              error,
              "Could not load the recent project. Open another project or import a backup.",
            ),
          },
        });
      }
    } catch (error) {
      set({
        ...cloneStarter(),
        ...resetUiState(),
        ...resetPersistenceState(),
        projects: [],
        currentProjectId: undefined,
        startMenuOpen: true,
        hydrated: true,
        storageNotice: {
          tone: "error",
          message: persistenceErrorMessage(
            error,
            "WarRoom failed to initialize. Start menu opened with a fresh state.",
          ),
        },
      });
    }
  },
  buildFullProjectExport: () =>
    buildProjectExport(toDocument(get()), "full-project"),
  buildAiSnapshotExport: () =>
    buildProjectExport(toDocument(get()), "ai-snapshot"),
  previewProjectImport: async ({ filename, bytes }) => {
    try {
      const parsed = await parseProjectImportArtifact(filename, bytes);
      const token = uid("import");
      const conflict = get().projects.some(
        (project) => project.id === parsed.document.project.id,
      );
      const preview: ProjectImportPreview = {
        token,
        ...parsed.preview,
        conflict,
      };
      set({
        pendingProjectImport: {
          token,
          document: parsed.document,
          preview,
        },
        storageNotice: undefined,
      });
      return preview;
    } catch (error) {
      const message = persistenceErrorMessage(
        error,
        "The selected project could not be read.",
      );
      const preview: ProjectImportPreview = {
        token: uid("import-error"),
        filename,
        project: get().project,
        sourceFormat: filename.toLowerCase().endsWith(".zip")
          ? "v2-zip"
          : "v2-json",
        sourceAppVersion: "unknown",
        schemaVersion: "unknown",
        exportType: "legacy-full-project",
        collectionCounts: {},
        historyCount: 0,
        checkpointCount: 0,
        trashCount: 0,
        warnings: [],
        errors: [message],
        conflict: false,
      };
      set({
        pendingProjectImport: undefined,
        storageNotice: { tone: "error", message },
      });
      return preview;
    }
  },
  commitProjectImport: async (resolution) => {
    const state = get();
    const pending = state.pendingProjectImport;
    if (!pending) {
      return { ok: false, error: "No validated project import is pending." };
    }
    if (pending.preview.errors.length) {
      return {
        ok: false,
        error: "Import is blocked until all validation errors are resolved.",
      };
    }

    const now = nowIso();
    const conflict = state.projects.some(
      (project) => project.id === pending.document.project.id,
    );
    const importAsCopy = conflict && resolution === "copy";
    const document: WarRoomDocument = importAsCopy
      ? {
          ...pending.document,
          project: {
            ...pending.document.project,
            id: uid("project"),
            name: `${pending.document.project.name} Imported copy`,
            updatedAt: now,
          },
        }
      : pending.document;
    const record = projectRecordFromDocument(document, now);
    const index = withProjectRecord(
      {
        version: 1,
        projects: importAsCopy
          ? state.projects
          : state.projects.filter((project) => project.id !== record.id),
        recentProjectId: record.id,
      },
      record,
    );
    const persistenceResult = await persistProjectSnapshot(
      record.id,
      document,
      index,
    );
    const message = persistenceResult.ok
      ? `${conflict && resolution === "replace" ? "Replaced" : "Imported"} "${document.project.name}".`
      : `Import could not be saved: ${persistenceResult.error}`;
    if (!persistenceResult.ok) {
      set({
        ...persistencePatchForSettledResult(persistenceResult),
        storageNotice: { tone: "error", message },
      });
      return { ok: false, error: message };
    }
    set({
      ...document,
      ...uiStateFromDocument(document),
      ...persistencePatchForSettledResult(persistenceResult),
      projects: index.projects,
      currentProjectId: record.id,
      startMenuOpen: false,
      hydrated: true,
      saveVersion: state.saveVersion + 1,
      pendingProjectImport: undefined,
      storageNotice: { tone: "success", message },
    });
    return { ok: true, projectId: record.id, message };
  },
  clearProjectImportPreview: () => set({ pendingProjectImport: undefined }),
  exportDocument: () => {
    return JSON.stringify(get().buildFullProjectExport(), null, 2);
  },
  exportAuditLog: (format) => {
    const state = get();
    const content =
      format === "csv"
        ? auditCsv(state.activities)
        : JSON.stringify(state.activities, null, 2);
    set((current) =>
      saveMutation(current, (document) =>
        appendActivity(document, {
          type: "Versions",
          eventKind: "Import/Export",
          source: "System",
          title: `Exported audit log as ${format.toUpperCase()}`,
          description: `${document.activities.length} immutable events`,
          summary: `Exported ${document.activities.length} audit events`,
          entities: [{ kind: "project", id: document.project.id, label: document.project.name }],
        }),
      ),
    );
    return content;
  },
  openProject: async (projectId) => {
    const state = get();
    const record = state.projects.find((project) => project.id === projectId);
    if (!record) return;
    const loaded = await loadProjectDocument(record);
    const document = loaded.document;
    const openedAt = nowIso();
    const openedRecord = projectRecordFromDocument(document, openedAt);
    const index = withProjectRecord(
      { version: 1, projects: state.projects, recentProjectId: projectId },
      openedRecord,
    );
    const persistenceResult = await persistProjectIndex(index);
    set({
      ...document,
      ...uiStateFromDocument(document),
      ...persistencePatchForSettledResult(persistenceResult),
      projects: index.projects,
      currentProjectId: projectId,
      startMenuOpen: false,
      hydrated: true,
      storageNotice: loaded.warning
        ? { tone: "error", message: loaded.warning }
        : undefined,
    });
  },
  createProject: async (input) => {
    const state = get();
    const document = newProjectDocument(input);
    const openedAt = nowIso();
    const record = projectRecordFromDocument(document, openedAt);
    const index = withProjectRecord(
      { version: 1, projects: state.projects, recentProjectId: record.id },
      record,
    );
    const persistenceResult = await persistProjectSnapshot(
      record.id,
      document,
      index,
    );
    set({
      ...document,
      ...uiStateFromDocument(document),
      ...persistencePatchForSettledResult(persistenceResult),
      projects: index.projects,
      currentProjectId: record.id,
      startMenuOpen: false,
      hydrated: true,
      saveVersion: state.saveVersion + 1,
      storageNotice: persistenceResult.ok
        ? undefined
        : { tone: "error", message: persistenceResult.error },
    });
  },
  duplicateProject: async (projectId) => {
    const state = get();
    const record = state.projects.find((project) => project.id === projectId);
    if (!record) return;
    const loaded = await loadProjectDocument(record);
    const source = loaded.document;
    const now = nowIso();
    const document = {
      ...source,
      project: {
        ...source.project,
        id: uid("project"),
        name: `${source.project.name} Copy`,
        createdAt: now,
        updatedAt: now,
      },
    };
    const duplicatedRecord = projectRecordFromDocument(document, now);
    const index = withProjectRecord(
      {
        version: 1,
        projects: state.projects,
        recentProjectId: duplicatedRecord.id,
      },
      duplicatedRecord,
    );
    const persistenceResult = await persistProjectSnapshot(
      duplicatedRecord.id,
      document,
      index,
    );
    set({
      ...document,
      ...uiStateFromDocument(document),
      ...persistencePatchForSettledResult(persistenceResult),
      projects: index.projects,
      currentProjectId: duplicatedRecord.id,
      startMenuOpen: false,
      hydrated: true,
      saveVersion: state.saveVersion + 1,
      storageNotice: loaded.warning
        ? { tone: "error", message: loaded.warning }
        : persistenceResult.ok
          ? undefined
          : { tone: "error", message: persistenceResult.error },
    });
  },
  importProjectFromJson: async (content) => {
    const preview = await get().previewProjectImport({
      filename: "import.json",
      bytes: new TextEncoder().encode(content),
    });
    if (preview.errors.length) {
      return { ok: false, error: preview.errors[0]! };
    }
    return get().commitProjectImport(preview.conflict ? "copy" : "replace");
  },
  deleteProject: async (projectId) => {
    const state = get();
    const remaining = state.projects.filter(
      (project) => project.id !== projectId,
    );
    const index = normalizeProjectIndex({
      version: 1,
      projects: remaining,
      recentProjectId:
        state.currentProjectId === projectId
          ? remaining[0]?.id
          : (state.currentProjectId ?? remaining[0]?.id),
    });
    await deleteRawProjectDocument(projectDocumentKey(projectId), projectId);
    const persistenceResult = await persistProjectIndex(index);
    if (state.currentProjectId === projectId) {
      set({
        ...cloneStarter(),
        ...resetUiState(),
        ...persistencePatchForSettledResult(persistenceResult),
        projects: index.projects,
        currentProjectId: undefined,
        startMenuOpen: true,
        hydrated: true,
        saveVersion: state.saveVersion + 1,
        storageNotice: persistenceResult.ok
          ? undefined
          : { tone: "error", message: persistenceResult.error },
      });
      return;
    }
    set({
      ...persistencePatchForSettledResult(persistenceResult),
      projects: index.projects,
      saveVersion: state.saveVersion + 1,
      storageNotice: persistenceResult.ok
        ? undefined
        : { tone: "error", message: persistenceResult.error },
    });
  },
  renameProject: async (projectId, patch) => {
    const state = get();
    const record = state.projects.find((project) => project.id === projectId);
    if (!record) return;
    const now = nowIso();
    const cleanedPatch = {
      name: patch.name?.trim(),
      description: patch.description?.trim(),
      stage: patch.stage?.trim(),
    };
    const nextRecord: ProjectRecord = {
      ...record,
      name: cleanedPatch.name || record.name,
      description:
        cleanedPatch.description === undefined
          ? record.description
          : cleanedPatch.description,
      stage: cleanedPatch.stage || record.stage,
      updatedAt: now,
    };
    const index = normalizeProjectIndex({
      version: 1,
      projects: [
        nextRecord,
        ...state.projects.filter((project) => project.id !== projectId),
      ],
      recentProjectId: state.currentProjectId,
    });
    const loaded =
      state.currentProjectId === projectId
        ? { document: toDocument(state) }
        : await loadProjectDocument(record);
    const document = loaded.document;
    const nextDocument = {
      ...document,
      project: {
        ...document.project,
        name: nextRecord.name,
        description: nextRecord.description,
        stage: nextRecord.stage,
        updatedAt: now,
      },
    };
    const persistenceResult = await persistProjectSnapshot(
      projectId,
      nextDocument,
      index,
    );
    const persistencePatch = persistencePatchForSettledResult(persistenceResult);
    const storageNotice = loaded.warning
      ? { tone: "error" as const, message: loaded.warning }
      : persistenceResult.ok
        ? undefined
        : { tone: "error" as const, message: persistenceResult.error };
    if (state.currentProjectId === projectId) {
      set({
        ...nextDocument,
        ...persistencePatch,
        projects: index.projects,
        saveVersion: state.saveVersion + 1,
        storageNotice,
      });
      return;
    }
    set({
      ...persistencePatch,
      projects: index.projects,
      saveVersion: state.saveVersion + 1,
      storageNotice,
    });
  },
  returnToStartMenu: () => set({ startMenuOpen: true }),
  setProjectSearch: (value) => set({ projectSearch: value }),
  resetProject: () => {
    const state = get();
    const currentId = state.currentProjectId;
    const starter = cloneStarter();
    const next = currentId
      ? {
          ...starter,
          project: {
            ...starter.project,
            id: currentId,
            name: state.project.name,
            description: state.project.description,
            stage: state.project.stage,
            progress: 0,
            createdAt: state.project.createdAt,
            updatedAt: nowIso(),
          },
        }
      : starter;
    const projectPatch = currentId ? persistActiveProject(state, next) : {};
    set({
      ...next,
      ...projectPatch,
      ...resetUiState(),
    });
  },
  resizePanel: (panelId, size) =>
    set((state) => {
      const current =
        state.layout.panels[panelId] ?? defaultWorkspaceLayout.panels[panelId];
      return saveLayout(state, {
        panels: {
          ...state.layout.panels,
          [panelId]: { ...current, size: clampPanelSize(panelId, size) },
        },
      });
    }),
  hidePanel: (panelId) =>
    set((state) => {
      const hiddenPanelIds = Array.from(
        new Set([...state.layout.hiddenPanelIds, panelId]),
      );
      return saveLayout(state, {
        hiddenPanelIds,
        fullscreenPanelId:
          state.layout.fullscreenPanelId === panelId
            ? undefined
            : state.layout.fullscreenPanelId,
        expandedPanelId:
          state.layout.expandedPanelId === panelId
            ? undefined
            : state.layout.expandedPanelId,
        nodeDetailMode:
          panelId === "nodeDetail" ? "hidden" : state.layout.nodeDetailMode,
      });
    }),
  restorePanel: (panelId) =>
    set((state) =>
      saveLayout(state, {
        hiddenPanelIds: state.layout.hiddenPanelIds.filter(
          (id) => id !== panelId,
        ),
        nodeDetailMode:
          panelId === "nodeDetail" && state.layout.nodeDetailMode === "hidden"
            ? "float"
            : state.layout.nodeDetailMode,
      }),
    ),
  setFullscreenPanel: (panelId) =>
    set((state) =>
      saveLayout(state, {
        fullscreenPanelId:
          state.layout.fullscreenPanelId === panelId ? undefined : panelId,
        expandedPanelId:
          panelId === "notebook" || panelId === "planning"
            ? panelId
            : state.layout.expandedPanelId,
      }),
    ),
  setExpandedPanel: (panelId) =>
    set((state) =>
      saveLayout(state, {
        expandedPanelId:
          state.layout.expandedPanelId === panelId ? undefined : panelId,
        fullscreenPanelId: panelId ? panelId : state.layout.fullscreenPanelId,
      }),
    ),
  setNodeDetailMode: (mode) =>
    set((state) =>
      saveLayout(state, {
        nodeDetailMode: mode,
        hiddenPanelIds:
          mode === "hidden"
            ? Array.from(
                new Set([...state.layout.hiddenPanelIds, "nodeDetail"]),
              )
            : state.layout.hiddenPanelIds.filter((id) => id !== "nodeDetail"),
      }),
    ),
  resetLayout: () =>
    set((state) => saveLayout(state, structuredClone(defaultWorkspaceLayout))),
  selectNode: (id) =>
    set((state) => ({
      ...saveWorkspaceState(state, { selectedNodeId: id }),
      selectedNodeIds: id ? [id] : [],
    })),
  setSelectedNodes: (ids) =>
    set((state) => ({
      ...state,
      selectedNodeIds: Array.from(new Set(ids.filter((id) => state.nodes.some((node) => node.id === id))),
      ),
    })),
  setActiveWarMapView: (viewId) =>
    set((state) =>
      ({
        ...saveWorkspaceState(state, {
          activeWarMapViewId: viewId,
          selectedNodeId: undefined,
        }),
        selectedNodeIds: [],
      }),
    ),
  openNotebookCategory: (category) =>
    set((state) => {
      const surface = category === "Design Notes" ? "Frontend" : category;
      return {
        ...saveWorkspaceState(state, {
          selectedCategory: surface,
          activeNotebookSurface: surface,
          selectedNoteId: undefined,
          selectedNodeId: undefined,
        }),
        selectedNodeIds: [],
        historyContextCategory:
          surface === "Version History"
            ? state.selectedCategory === "Version History"
              ? state.historyContextCategory
              : state.selectedCategory
            : state.historyContextCategory,
      };
    }),
  setSelectedCategory: (category) => get().openNotebookCategory(category),
  setActiveNotebookSurface: (surface) =>
    set((state) => {
      const nextSurface = surface === "Design Notes" ? "Frontend" : surface;
      return {
        ...saveWorkspaceState(state, {
          activeNotebookSurface: nextSurface,
          selectedCategory:
            nextSurface === "WarMap" ? state.selectedCategory : nextSurface,
          selectedNoteId: undefined,
          selectedNodeId: undefined,
        }),
        selectedNodeIds: [],
      };
    }),
  setSelectedNote: (id) =>
    set((state) => saveWorkspaceState(state, { selectedNoteId: id })),
  setNoteSearch: (value) =>
    set((state) => saveWorkspaceState(state, { noteSearch: value })),
  setNoteTypeFilter: (value) =>
    set((state) => saveWorkspaceState(state, { noteTypeFilter: value })),
  setActivityFilter: (value) =>
    set((state) => saveWorkspaceState(state, { activityFilter: value })),
  createCheckpoint: (label, milestone = "checkpoint") => {
    const checkpointId = uid("checkpoint");
    set((state) =>
      saveMutation(state, (document) => {
        const eventId = uid("activity");
        const timestamp = nowIso();
        const checkpoint = {
          id: checkpointId,
          label: label.trim() || "Checkpoint",
          milestone,
          createdAt: timestamp,
          eventId,
          snapshot: coreSnapshot(document),
        };
        const event: ActivityEvent = {
          id: eventId,
          timestamp,
          type: "Versions",
          eventKind: "Import/Export",
          source: "Manual",
          impact: "Medium",
          sessionId: sessionIdFor(timestamp, document.activities[0]),
          title: `Created ${milestoneLabel(milestone)}`,
          description: checkpoint.label,
          summary: `Saved project state as "${checkpoint.label}"`,
          checkpointId,
          entities: [{ kind: "project", id: document.project.id, label: document.project.name }],
        };
        return {
          ...document,
          historyCheckpoints: [checkpoint, ...document.historyCheckpoints].slice(0, 20),
          activities: [event, ...document.activities].slice(0, 500),
          project: { ...document.project, updatedAt: timestamp },
        };
      }),
    );
    return checkpointId;
  },
  previewCheckpoint: (id) =>
    get().historyCheckpoints.find((checkpoint) => checkpoint.id === id)?.snapshot,
  restoreCheckpoint: (id) =>
    set((state) =>
      saveMutation(state, (document) => {
        const checkpoint = document.historyCheckpoints.find((item) => item.id === id);
        if (!checkpoint) return document;
        const timestamp = nowIso();
        const preRestoreId = uid("checkpoint");
        const restoreEventId = uid("activity");
        const preRestore = {
          id: preRestoreId,
          label: `Before restore: ${checkpoint.label}`,
          milestone: "checkpoint" as const,
          createdAt: timestamp,
          eventId: restoreEventId,
          snapshot: coreSnapshot(document),
        };
        const restored = checkpoint.snapshot;
        const event: ActivityEvent = {
          id: restoreEventId,
          timestamp,
          type: "Versions",
          eventKind: "Import/Export",
          source: "System",
          impact: "High",
          sessionId: sessionIdFor(timestamp, document.activities[0]),
          title: `Restored checkpoint: "${checkpoint.label}"`,
          description: "Full project state restored",
          summary: "Restored notes, tasks, decisions, WarMap, and layout",
          checkpointId: preRestoreId,
          restoreOfEventId: checkpoint.eventId,
          entities: [{ kind: "project", id: document.project.id, label: document.project.name }],
          before: snapshotCounts(document),
          after: snapshotCounts(restored),
        };
        return {
          ...document,
          ...structuredClone(restored),
          project: { ...restored.project, updatedAt: timestamp },
          historyCheckpoints: [preRestore, ...document.historyCheckpoints].slice(0, 20),
          recycleBin: document.recycleBin,
          activities: [event, ...document.activities].slice(0, 500),
        };
      }),
    ),
  restoreDeletedItem: (eventId) =>
    set((state) =>
      saveMutation(state, (document) => {
        const event = document.activities.find((item) => item.id === eventId);
        const entity = event?.entities?.[0];
        if (!event || !entity) return document;
        const deleted = document.recycleBin.find(
          (item) => item.entityId === entity.id && item.entityKind === entity.kind,
        );
        if (!deleted) return document;
        let next = document;
        if (deleted.entityKind === "note") {
          const { __linkedDecisionIds, ...notePayload } = deleted.payload;
          const note = notePayload as unknown as Note;
          const decisionIds = Array.isArray(__linkedDecisionIds)
            ? __linkedDecisionIds.filter((id): id is string => typeof id === "string")
            : [];
          next = {
            ...next,
            notes: [note, ...next.notes],
            nodes: next.nodes.map((node) =>
              note.linkedNodeIds.includes(node.id)
                ? { ...node, linkedNoteIds: uniqueIds([...node.linkedNoteIds, note.id]) }
                : node,
            ),
            tasks: next.tasks.map((task) =>
              note.linkedTaskIds.includes(task.id)
                ? { ...task, linkedNoteIds: uniqueIds([...task.linkedNoteIds, note.id]) }
                : task,
            ),
            decisions: next.decisions.map((decision) =>
              decisionIds.includes(decision.id)
                ? { ...decision, linkedNoteIds: uniqueIds([...decision.linkedNoteIds, note.id]) }
                : decision,
            ),
          };
        } else if (deleted.entityKind === "task") {
          const task = deleted.payload as unknown as Task;
          next = {
            ...next,
            tasks: [task, ...next.tasks],
            nodes: next.nodes.map((node) =>
              node.id === task.linkedNodeId
                ? { ...node, linkedTaskIds: uniqueIds([...node.linkedTaskIds, task.id]) }
                : node,
            ),
            notes: next.notes.map((note) =>
              task.linkedNoteIds.includes(note.id)
                ? { ...note, linkedTaskIds: uniqueIds([...note.linkedTaskIds, task.id]) }
                : note,
            ),
          };
        } else if (deleted.entityKind === "decision") {
          const decision = deleted.payload as unknown as Decision;
          next = {
            ...next,
            decisions: [decision, ...next.decisions],
            nodes: next.nodes.map((node) =>
              node.id === decision.linkedNodeId
                ? { ...node, linkedDecisionIds: uniqueIds([...node.linkedDecisionIds, decision.id]) }
                : node,
            ),
          };
        } else if (deleted.entityKind === "node") {
          const { __connectedEdges, ...nodePayload } = deleted.payload;
          const node = nodePayload as unknown as WarMapNode;
          const connectedEdges = Array.isArray(__connectedEdges)
            ? (__connectedEdges as WarMapEdge[])
            : [];
          next = {
            ...next,
            nodes: [...next.nodes, node],
            edges: [...next.edges, ...connectedEdges],
            notes: next.notes.map((note) =>
              node.linkedNoteIds.includes(note.id)
                ? { ...note, linkedNodeIds: uniqueIds([...note.linkedNodeIds, node.id]) }
                : note,
            ),
            tasks: next.tasks.map((task) =>
              node.linkedTaskIds.includes(task.id)
                ? { ...task, linkedNodeId: node.id }
                : task,
            ),
            decisions: next.decisions.map((decision) =>
              node.linkedDecisionIds.includes(decision.id)
                ? { ...decision, linkedNodeId: node.id }
                : decision,
            ),
          };
        } else if (deleted.entityKind === "edge") {
          next = { ...next, edges: [...next.edges, deleted.payload as unknown as WarMapEdge] };
        }
        return appendActivity(
          {
            ...next,
            recycleBin: next.recycleBin.filter(
              (item) =>
                !(
                  item.entityKind === deleted.entityKind &&
                  item.entityId === deleted.entityId
                ),
            ),
          },
          {
            type: event.type,
            eventKind: event.eventKind,
            source: "System",
            impact: "Medium",
            title: `Restored ${deleted.entityKind}: "${deleted.label}"`,
            description: "Recovered from recycle bin",
            summary: `Recovered deleted ${deleted.entityKind}`,
            restoreOfEventId: event.id,
            entities: [{ kind: deleted.entityKind, id: deleted.entityId, label: deleted.label }],
            after: deleted.payload,
          },
        );
      }),
    ),
  updateProject: (patch) =>
    set((state) =>
      saveMutation(state, (document) => ({
        ...document,
        project: { ...document.project, ...patch, updatedAt: nowIso() },
      })),
    ),
  quickCapture: (body, type) => {
    const cleanBody = body.trim();
    if (!cleanBody) return;
    const title = titleFromBody(cleanBody);
    const category = defaultCategoryFor(type);
    if (type === "Task" || type === "Feature" || type === "Bug") {
      get().addTask({
        title,
        description: cleanBody,
        category,
        priority: type === "Bug" ? "High" : "Medium",
        status: "Backlog",
      });
      return;
    }
    if (type === "Decision") {
      get().addDecision({
        title,
        summary: cleanBody,
        reason: "",
        alternatives: "",
        status: "active",
      });
      return;
    }
    get().addNote({ title, body: cleanBody, category, type });
  },
  addNote: (input) => {
    const createdAt = nowIso();
    const note: Note = {
      id: uid("note"),
      title: input.title,
      body: input.body,
      category: input.category,
      interfaceFacet: input.interfaceFacet,
      tags: input.tags ?? [],
      type: input.type ?? "Note",
      important: input.important ?? false,
      linkedNodeIds: uniqueIds(input.linkedNodeIds ?? []),
      linkedTaskIds: uniqueIds(input.linkedTaskIds ?? []),
      createdAt,
      updatedAt: createdAt,
    };
    set((state) =>
      saveMutation(state, (document) => {
        const nodeIds = new Set(document.nodes.map((node) => node.id));
        const linkedNodeIds = note.linkedNodeIds.filter((id) =>
          nodeIds.has(id),
        );
        const linkedNodeSet = new Set(linkedNodeIds);
        const nextNote = { ...note, linkedNodeIds };
        const nodes = linkedNodeSet.size
          ? document.nodes.map((node) =>
              linkedNodeSet.has(node.id)
                ? {
                    ...node,
                    linkedNoteIds: uniqueIds([...node.linkedNoteIds, note.id]),
                    updatedAt: createdAt,
                  }
                : node,
            )
          : document.nodes;

        return appendActivity(
          { ...document, notes: [nextNote, ...document.notes], nodes },
          {
            type: nextNote.type === "Research item" ? "Research" : "Notes",
            eventKind: "Note",
            title: `Created note: "${nextNote.title}"`,
            description: nextNote.category,
            summary: `Created note in ${nextNote.category}`,
            category: nextNote.category,
            relatedObjectId: nextNote.id,
            entities: [{ kind: "note", id: nextNote.id, label: nextNote.title }],
            after: auditFields(nextNote),
          },
        );
      }),
    );
    return note.id;
  },
  updateNote: (id, patch) =>
    set((state) =>
      saveMutation(state, (document) => {
        const previousNote = document.notes.find((note) => note.id === id);
        if (!previousNote) return document;
        const linkedNodeIdsChanged = Object.prototype.hasOwnProperty.call(
          patch,
          "linkedNodeIds",
        );
        const validNodeIds = new Set(document.nodes.map((node) => node.id));
        const linkedNodeIds = linkedNodeIdsChanged
          ? uniqueIds(patch.linkedNodeIds ?? []).filter((nodeId) =>
              validNodeIds.has(nodeId),
            )
          : undefined;
        const nextPatch = linkedNodeIdsChanged
          ? { ...patch, linkedNodeIds }
          : patch;
        const nodes =
          !linkedNodeIdsChanged || !linkedNodeIds
            ? document.nodes
            : document.nodes.map((node) => {
                const shouldLink = linkedNodeIds.includes(node.id);
                const hasLink = node.linkedNoteIds.includes(id);
                if (shouldLink) {
                  return {
                    ...node,
                    linkedNoteIds: uniqueIds([...node.linkedNoteIds, id]),
                    updatedAt: nowIso(),
                  };
                }
                if (hasLink) {
                  return {
                    ...node,
                    linkedNoteIds: node.linkedNoteIds.filter(
                      (noteId) => noteId !== id,
                    ),
                    updatedAt: nowIso(),
                  };
                }
                return node;
              });

        return appendActivity(
          {
            ...document,
            notes: document.notes.map((note) =>
              note.id === id
                ? { ...note, ...nextPatch, updatedAt: nowIso() }
                : note,
            ),
            nodes,
          },
          {
            type: "Notes",
            eventKind: "Note",
            coalesceKey: `note:${id}:edit`,
            title: "Edited note",
            description: patch.title ?? "Note details changed",
            summary: summarizePatch("Note", previousNote, {
              ...previousNote,
              ...nextPatch,
            }),
            category: (nextPatch.category ?? previousNote.category) as string,
            relatedObjectId: id,
            entities: [
              {
                kind: "note",
                id,
                label: String(nextPatch.title ?? previousNote.title),
              },
            ],
            before: auditFields(previousNote),
            after: auditFields({ ...previousNote, ...nextPatch }),
          },
        );
      }),
    ),
  deleteNote: (id) =>
    set((state) =>
      {
        const selected = state.notes.find((note) => note.id === id);
        return {
        ...saveMutation(state, (document) => {
          const note = document.notes.find((item) => item.id === id);
          if (!note) return document;
          return appendActivity(
            {
              ...document,
              notes: document.notes.filter((note) => note.id !== id),
              nodes: document.nodes.map((node) => ({
                ...node,
                linkedNoteIds: node.linkedNoteIds.filter(
                  (noteId) => noteId !== id,
                ),
              })),
              tasks: document.tasks.map((task) => ({
                ...task,
                linkedNoteIds: task.linkedNoteIds.filter(
                  (noteId) => noteId !== id,
                ),
              })),
              decisions: document.decisions.map((decision) => ({
                ...decision,
                linkedNoteIds: decision.linkedNoteIds.filter(
                  (noteId) => noteId !== id,
                ),
              })),
              recycleBin: [
                {
                  id: uid("deleted"),
                  entityKind: "note" as const,
                  entityId: note.id,
                  label: note.title,
                  deletedAt: nowIso(),
                  payload: {
                    ...(note as unknown as Record<string, unknown>),
                    __linkedDecisionIds: document.decisions
                      .filter((decision) => decision.linkedNoteIds.includes(note.id))
                      .map((decision) => decision.id),
                  },
                },
                ...document.recycleBin,
              ].slice(0, 100),
            },
            {
              type: "Notes",
              eventKind: "Note",
              impact: "High",
              title: "Deleted note",
              description: "Removed note and links",
              summary: `Deleted note "${note.title}"`,
              category: note.category,
              relatedObjectId: id,
              entities: [{ kind: "note", id, label: note.title }],
              before: auditFields(note),
            },
          );
        }),
        selectedNoteId: state.selectedNoteId === id ? undefined : state.selectedNoteId,
        storageNotice: selected
          ? { tone: "info", message: `"${selected.title}" can be recovered from Version History.` }
          : state.storageNotice,
      };
      },
    ),
  addTask: (input) =>
    set((state) =>
      saveMutation(state, (document) => {
        const createdAt = nowIso();
        const linkedNodeId =
          input.linkedNodeId &&
          document.nodes.some((node) => node.id === input.linkedNodeId)
            ? input.linkedNodeId
            : undefined;
        const task: Task = {
          id: uid("task"),
          title: input.title,
          description: input.description ?? "",
          status: input.status ?? "Backlog",
          priority: input.priority ?? "Medium",
          category: input.category ?? "Planning",
          assignedRoleId:
            input.assignedRoleId ?? document.roles[0]?.id ?? "role_architect",
          linkedNodeId,
          linkedNoteIds: uniqueIds(input.linkedNoteIds ?? []),
          dueDate: input.dueDate,
          agentReady: input.agentReady ?? false,
          agentObjective: input.agentObjective ?? "",
          agentContext: input.agentContext ?? "",
          acceptanceCriteria: input.acceptanceCriteria ?? [],
          filesHint: input.filesHint ?? [],
          riskLevel: input.riskLevel ?? "Medium",
          blockedReason: input.blockedReason,
          estimate: input.estimate,
          sortOrder: input.sortOrder ?? document.tasks.length,
          createdAt,
          updatedAt: createdAt,
        };
        const nodes = linkedNodeId
          ? document.nodes.map((node) =>
              node.id === linkedNodeId
                ? {
                    ...node,
                    linkedTaskIds: Array.from(
                      new Set([...node.linkedTaskIds, task.id]),
                    ),
                    updatedAt: nowIso(),
                  }
                : node,
            )
          : document.nodes;
        return appendActivity(
          { ...document, tasks: [task, ...document.tasks], nodes },
          {
            type: task.category === "Bugs" ? "Bugs" : "Tasks",
            eventKind: "Task",
            title: `Created task: "${task.title}"`,
            description: task.status,
            summary: `Created task in ${task.status}`,
            category: task.category,
            relatedObjectId: task.id,
            entities: [{ kind: "task", id: task.id, label: task.title }],
            after: auditFields(task),
          },
        );
      }),
    ),
  updateTask: (id, patch) =>
    set((state) =>
      saveMutation(state, (document) => {
        const previousTask = document.tasks.find((task) => task.id === id);
        if (!previousTask) return document;
        const linkedNodeChanged = Object.prototype.hasOwnProperty.call(
          patch,
          "linkedNodeId",
        );
        const linkedNodeId =
          linkedNodeChanged &&
          patch.linkedNodeId &&
          document.nodes.some((node) => node.id === patch.linkedNodeId)
            ? patch.linkedNodeId
            : undefined;
        const nextPatch = linkedNodeChanged
          ? { ...patch, linkedNodeId }
          : patch;
        const tasks = document.tasks.map((task) =>
          task.id === id ? { ...task, ...nextPatch, updatedAt: nowIso() } : task,
        );
        const nodes =
          !linkedNodeChanged
            ? document.nodes
            : document.nodes.map((node) => {
                const hadTask = node.linkedTaskIds.includes(id);
                if (linkedNodeId && node.id === linkedNodeId) {
                  return {
                    ...node,
                    linkedTaskIds: Array.from(new Set([...node.linkedTaskIds, id])),
                    updatedAt: nowIso(),
                  };
                }
                if (hadTask) {
                  return {
                    ...node,
                    linkedTaskIds: node.linkedTaskIds.filter((taskId) => taskId !== id),
                    updatedAt: nowIso(),
                  };
                }
                return node;
              });
        return appendActivity(
          { ...document, tasks, nodes },
          {
            type: patch.category === "Bugs" ? "Bugs" : "Tasks",
            eventKind: "Task",
            coalesceKey: `task:${id}:edit`,
            title: "Edited task",
            description: patch.status ?? patch.title ?? "Task details changed",
            summary: summarizePatch("Task", previousTask, {
              ...previousTask,
              ...nextPatch,
            }),
            category: String(nextPatch.category ?? previousTask.category),
            relatedObjectId: id,
            entities: [
              {
                kind: "task",
                id,
                label: String(nextPatch.title ?? previousTask.title),
              },
            ],
            before: auditFields(previousTask),
            after: auditFields({ ...previousTask, ...nextPatch }),
          },
        );
      }),
    ),
  moveTask: (id, patch) =>
    set((state) =>
      saveMutation(state, (document) => {
        const previousTask = document.tasks.find((task) => task.id === id);
        if (!previousTask) return document;
        const nextTask = { ...previousTask, ...patch, updatedAt: nowIso() };
        return appendActivity(
          {
            ...document,
            tasks: document.tasks.map((task) =>
              task.id === id ? nextTask : task,
            ),
          },
          {
            type: "Tasks",
            eventKind: "Task",
            title: "Moved task",
            description: patch.status ?? patch.assignedRoleId ?? "Task position changed",
            summary: summarizePatch("Task", previousTask, nextTask),
            category: previousTask.category,
            relatedObjectId: id,
            entities: [{ kind: "task", id, label: previousTask.title }],
            before: auditFields(previousTask),
            after: auditFields(nextTask),
          },
        );
      }),
    ),
  deleteTask: (id) =>
    set((state) =>
      saveMutation(state, (document) => {
        const task = document.tasks.find((item) => item.id === id);
        if (!task) return document;
        return appendActivity(
          {
            ...document,
            tasks: document.tasks.filter((item) => item.id !== id),
            nodes: document.nodes.map((node) => ({
              ...node,
              linkedTaskIds: node.linkedTaskIds.filter((taskId) => taskId !== id),
            })),
            notes: document.notes.map((note) => ({
              ...note,
              linkedTaskIds: note.linkedTaskIds.filter((taskId) => taskId !== id),
            })),
            decisions: document.decisions.map((decision) => ({
              ...decision,
              linkedTaskIds: decision.linkedTaskIds.filter((taskId) => taskId !== id),
            })),
            recycleBin: [
              {
                id: uid("deleted"),
                entityKind: "task" as const,
                entityId: task.id,
                label: task.title,
                deletedAt: nowIso(),
                payload: task as unknown as Record<string, unknown>,
              },
              ...document.recycleBin,
            ].slice(0, 100),
          },
          {
            type: "Tasks",
            eventKind: "Task",
            impact: "High",
            title: "Deleted task",
            description: "Removed task and links",
            summary: `Deleted task "${task.title}"`,
            category: task.category,
            relatedObjectId: task.id,
            entities: [{ kind: "task", id: task.id, label: task.title }],
            before: auditFields(task),
          },
        );
      }),
    ),
  setTaskAgentPacket: (id, patch) =>
    set((state) =>
      saveMutation(state, (document) => {
        const previousTask = document.tasks.find((task) => task.id === id);
        if (!previousTask) return document;
        const nextTask = { ...previousTask, ...patch, updatedAt: nowIso() };
        return appendActivity(
          {
            ...document,
            tasks: document.tasks.map((task) =>
              task.id === id ? nextTask : task,
            ),
          },
          {
            type: "Tasks",
            eventKind: "Task",
            coalesceKey: `task:${id}:agent-packet`,
            title: "Edited task agent packet",
            description: "Task handoff details changed",
            summary: "Task agent handoff details changed",
            category: previousTask.category,
            relatedObjectId: id,
            entities: [{ kind: "task", id, label: previousTask.title }],
            before: auditFields(previousTask),
            after: auditFields(nextTask),
          },
        );
      }),
    ),
  markTaskBlocked: (id, reason) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            tasks: document.tasks.map((task) =>
              task.id === id
                ? {
                    ...task,
                    status: "Blocked",
                    blockedReason: reason,
                    updatedAt: nowIso(),
                  }
                : task,
            ),
          },
          {
            type: "Tasks",
            title: "Blocked task",
            description: reason || "Task marked blocked",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  markTaskAgentReady: (id, ready) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            tasks: document.tasks.map((task) =>
              task.id === id
                ? {
                    ...task,
                    agentReady: ready,
                    updatedAt: nowIso(),
                  }
                : task,
            ),
          },
          {
            type: "Tasks",
            title: ready ? "Task ready for agent" : "Task needs more planning",
            description: ready ? "Agent handoff packet approved" : "Agent handoff packet reopened",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  addDecision: (input) =>
    set((state) =>
      saveMutation(state, (document) => {
        const createdAt = nowIso();
        const linkedNodeId =
          input.linkedNodeId &&
          document.nodes.some((node) => node.id === input.linkedNodeId)
            ? input.linkedNodeId
            : undefined;
        const decision: Decision = {
          id: uid("decision"),
          title: input.title,
          summary: input.summary ?? "",
          reason: input.reason ?? "",
          alternatives: input.alternatives ?? "",
          status: input.status ?? "active",
          linkedNodeId,
          linkedNoteIds: uniqueIds(input.linkedNoteIds ?? []),
          linkedTaskIds: uniqueIds(input.linkedTaskIds ?? []),
          createdAt,
          updatedAt: createdAt,
        };
        const nodes = linkedNodeId
          ? document.nodes.map((node) =>
              node.id === linkedNodeId
                ? {
                    ...node,
                    linkedDecisionIds: Array.from(
                      new Set([...node.linkedDecisionIds, decision.id]),
                    ),
                    updatedAt: nowIso(),
                  }
                : node,
            )
          : document.nodes;
        return appendActivity(
          { ...document, decisions: [decision, ...document.decisions], nodes },
          {
            type: "Decisions",
            eventKind: "Decision",
            title: `Created decision: "${decision.title}"`,
            description: decision.status,
            summary: `Recorded ${decision.status} decision`,
            relatedObjectId: decision.id,
            entities: [{ kind: "decision", id: decision.id, label: decision.title }],
            after: auditFields(decision),
          },
        );
      }),
    ),
  updateDecision: (id, patch) =>
    set((state) =>
      saveMutation(state, (document) => {
        const previousDecision = document.decisions.find((decision) => decision.id === id);
        if (!previousDecision) return document;
        const linkedNodeChanged = Object.prototype.hasOwnProperty.call(
          patch,
          "linkedNodeId",
        );
        const linkedNodeId =
          linkedNodeChanged &&
          patch.linkedNodeId &&
          document.nodes.some((node) => node.id === patch.linkedNodeId)
            ? patch.linkedNodeId
            : undefined;
        const nextPatch = linkedNodeChanged
          ? { ...patch, linkedNodeId }
          : patch;
        const nodes =
          !linkedNodeChanged
            ? document.nodes
            : document.nodes.map((node) => {
                const hadDecision = node.linkedDecisionIds.includes(id);
                if (linkedNodeId && node.id === linkedNodeId) {
                  return {
                    ...node,
                    linkedDecisionIds: uniqueIds([
                      ...node.linkedDecisionIds,
                      id,
                    ]),
                    updatedAt: nowIso(),
                  };
                }
                if (hadDecision) {
                  return {
                    ...node,
                    linkedDecisionIds: node.linkedDecisionIds.filter(
                      (decisionId) => decisionId !== id,
                    ),
                    updatedAt: nowIso(),
                  };
                }
                return node;
              });

        return appendActivity(
          {
            ...document,
            decisions: document.decisions.map((decision) =>
              decision.id === id
                ? { ...decision, ...nextPatch, updatedAt: nowIso() }
                : decision,
            ),
            nodes,
          },
          {
            type: "Decisions",
            eventKind: "Decision",
            coalesceKey: `decision:${id}:edit`,
            title: "Edited decision",
            description:
              patch.status ?? patch.title ?? "Decision details changed",
            summary: summarizePatch("Decision", previousDecision, {
              ...previousDecision,
              ...nextPatch,
            }),
            relatedObjectId: id,
            entities: [
              {
                kind: "decision",
                id,
                label: String(nextPatch.title ?? previousDecision.title),
              },
            ],
            before: auditFields(previousDecision),
            after: auditFields({ ...previousDecision, ...nextPatch }),
          },
        );
      }),
    ),
  deleteDecision: (id) =>
    set((state) =>
      saveMutation(state, (document) => {
        const decision = document.decisions.find((item) => item.id === id);
        if (!decision) return document;
        return appendActivity(
          {
            ...document,
            decisions: document.decisions.filter((item) => item.id !== id),
            nodes: document.nodes.map((node) => ({
              ...node,
              linkedDecisionIds: node.linkedDecisionIds.filter(
                (decisionId) => decisionId !== id,
              ),
            })),
            recycleBin: [
              {
                id: uid("deleted"),
                entityKind: "decision" as const,
                entityId: decision.id,
                label: decision.title,
                deletedAt: nowIso(),
                payload: decision as unknown as Record<string, unknown>,
              },
              ...document.recycleBin,
            ].slice(0, 100),
          },
          {
            type: "Decisions",
            eventKind: "Decision",
            impact: "High",
            title: "Deleted decision",
            description: "Removed decision and links",
            summary: `Deleted decision "${decision.title}"`,
            relatedObjectId: decision.id,
            entities: [{ kind: "decision", id: decision.id, label: decision.title }],
            before: auditFields(decision),
          },
        );
      }),
    ),
  addApiRequirement: (input) => {
    const createdAt = nowIso();
    const requirement: ApiRequirement = {
      id: uid("api"),
      name: input.name,
      purpose: input.purpose ?? "",
      category: input.category ?? "General",
      keyName: input.keyName ?? "",
      authType: input.authType ?? "API key",
      status: input.status ?? "Needed",
      priority: input.priority ?? "Medium",
      sourceType: input.sourceType ?? "Manual",
      confidence: input.confidence ?? 60,
      linkedNodeIds: input.linkedNodeIds ?? [],
      notes: input.notes ?? "",
      billingModel: input.billingModel ?? "Usage based",
      estimatedMonthlyCost: input.estimatedMonthlyCost ?? {
        low: 0,
        expected: 0,
        high: 0,
      },
      citationUrl: input.citationUrl,
      researchedAt: input.researchedAt,
      environments: normalizeApiEnvironments(
        input.environments,
        input.keyName ?? "",
        input.estimatedMonthlyCost?.expected ?? 0,
      ),
      providerComparisons: input.providerComparisons?.length
        ? input.providerComparisons
        : [
            defaultProviderComparison({
              name: input.name,
              billingModel: input.billingModel ?? "Usage based",
              estimatedMonthlyCost: input.estimatedMonthlyCost ?? {
                low: 0,
                expected: 0,
                high: 0,
              },
            }),
          ],
      ownerRoleId: input.ownerRoleId ?? "",
      linkedTaskIds: input.linkedTaskIds ?? [],
      linkedDecisionIds: input.linkedDecisionIds ?? [],
      reviewCadence: input.reviewCadence ?? "Monthly",
      nextReviewAt: input.nextReviewAt,
      approvedDecisionId: input.approvedDecisionId,
      operationalStatus: input.operationalStatus ?? "Unknown",
      lastHealthyAt: input.lastHealthyAt,
      lastIncidentAt: input.lastIncidentAt,
      quotaNotes: input.quotaNotes ?? "",
      webhookStatus: input.webhookStatus ?? "Unknown",
      contractRenewalDate: input.contractRenewalDate,
      createdAt,
      updatedAt: createdAt,
    };
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            apiRequirements: [requirement, ...document.apiRequirements],
          },
          {
            type: "Research",
            title: `Added API requirement: "${requirement.name}"`,
            description: `${requirement.category} / ${requirement.status}`,
            relatedObjectId: requirement.id,
          },
        ),
      ),
    );
    return requirement.id;
  },
  updateApiRequirement: (id, patch) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            apiRequirements: document.apiRequirements.map((requirement) =>
              requirement.id === id
                ? { ...requirement, ...patch, updatedAt: nowIso() }
                : requirement,
            ),
          },
          {
            type: "Research",
            title: "Updated API requirement",
            description:
              patch.status ?? patch.name ?? "Integration details changed",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  deleteApiRequirement: (id) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            apiRequirements: document.apiRequirements.filter(
              (requirement) => requirement.id !== id,
            ),
            apiResearchItems: document.apiResearchItems.map((item) => ({
              ...item,
              relatedApiIds: item.relatedApiIds.filter((apiId) => apiId !== id),
              updatedAt: item.relatedApiIds.includes(id)
                ? nowIso()
                : item.updatedAt,
            })),
          },
          {
            type: "Research",
            title: "Deleted API requirement",
            description: "Removed integration requirement and research links",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  acceptApiSuggestion: (suggestion) => {
    const existing = get().apiRequirements.find((requirement) =>
      apiRequirementMatchesSuggestion(requirement, suggestion),
    );
    if (existing) return existing.id;

    return get().addApiRequirement({
      name: suggestion.name,
      purpose: suggestion.purpose,
      category: suggestion.category,
      keyName: suggestion.keyName,
      authType: suggestion.authType,
      priority: suggestion.priority,
      sourceType: "WarMap signal",
      confidence: suggestion.confidence,
      linkedNodeIds: suggestion.linkedNodeIds,
      notes: suggestion.rationale,
      billingModel: suggestion.billingModel,
      estimatedMonthlyCost: suggestion.estimatedMonthlyCost,
    });
  },
  linkApiRequirementToNode: (apiId, nodeId) =>
    set((state) =>
      saveMutation(state, (document) => {
        const requirementExists = document.apiRequirements.some(
          (requirement) => requirement.id === apiId,
        );
        const nodeExists = document.nodes.some((node) => node.id === nodeId);
        if (!requirementExists || !nodeExists) return document;

        return appendActivity(
          {
            ...document,
            apiRequirements: document.apiRequirements.map((requirement) =>
              requirement.id === apiId
                ? {
                    ...requirement,
                    linkedNodeIds: Array.from(
                      new Set([...requirement.linkedNodeIds, nodeId]),
                    ),
                    updatedAt: nowIso(),
                  }
                : requirement,
            ),
          },
          {
            type: "Research",
            title: "Linked API requirement to WarMap node",
            description: "Integration source link created",
            relatedObjectId: apiId,
          },
        );
      }),
    ),
  unlinkApiRequirementFromNode: (apiId, nodeId) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            apiRequirements: document.apiRequirements.map((requirement) =>
              requirement.id === apiId
                ? {
                    ...requirement,
                    linkedNodeIds: requirement.linkedNodeIds.filter(
                      (linkedNodeId) => linkedNodeId !== nodeId,
                    ),
                    updatedAt: nowIso(),
                  }
                : requirement,
            ),
          },
          {
            type: "Research",
            title: "Unlinked API requirement from WarMap node",
            description: "Integration source link removed",
            relatedObjectId: apiId,
          },
        ),
      ),
    ),
  addApiResearchItem: (input) => {
    const createdAt = nowIso();
    const item: ApiResearchItem = {
      id: uid("api_research"),
      title: input.title,
      summary: input.summary ?? "",
      source: input.source ?? "Manual research",
      basedOn: input.basedOn ?? "Idea tab and WarMap signals",
      citationUrl: input.citationUrl,
      confidence: input.confidence ?? 50,
      relatedApiIds: input.relatedApiIds ?? [],
      providerName: input.providerName ?? "",
      pros: input.pros ?? "",
      cons: input.cons ?? "",
      risks: input.risks ?? "",
      slaNotes: input.slaNotes ?? "",
      complianceFit: input.complianceFit ?? "",
      contractConstraints: input.contractConstraints ?? "",
      finalRecommendation: input.finalRecommendation ?? "",
      recommendationRationale: input.recommendationRationale ?? "",
      createdAt,
      updatedAt: createdAt,
    };
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            apiResearchItems: [item, ...document.apiResearchItems],
          },
          {
            type: "Research",
            title: `Added API research: "${item.title}"`,
            description: item.source,
            relatedObjectId: item.id,
          },
        ),
      ),
    );
    return item.id;
  },
  updateApiResearchItem: (id, patch) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            apiResearchItems: document.apiResearchItems.map((item) =>
              item.id === id ? { ...item, ...patch, updatedAt: nowIso() } : item,
            ),
          },
          {
            type: "Research",
            title: "Updated API research",
            description: patch.title ?? "Research details changed",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  deleteApiResearchItem: (id) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            apiResearchItems: document.apiResearchItems.filter(
              (item) => item.id !== id,
            ),
          },
          {
            type: "Research",
            title: "Deleted API research",
            description: "Removed integration research item",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  addFrontendScreen: (input) => {
    const createdAt = nowIso();
    const screen: FrontendScreen = {
      ...frontendBaseRecord({
        id: uid("fe_screen"),
        status: input.status,
        sourceType: input.sourceType,
        lastUpdatedAt: input.lastUpdatedAt,
        linkedNodeIds: input.linkedNodeIds,
        linkedNoteIds: input.linkedNoteIds,
        linkedTaskIds: input.linkedTaskIds,
        linkedDecisionIds: input.linkedDecisionIds,
        evidenceUrl: input.evidenceUrl,
        notes: input.notes,
        createdAt,
      }),
      name: input.name,
      route: input.route ?? "",
      purpose: input.purpose ?? "",
      flowIds: uniqueIds(input.flowIds ?? []),
      componentIds: uniqueIds(input.componentIds ?? []),
      stateIds: uniqueIds(input.stateIds ?? []),
    };
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          { ...document, frontendScreens: [screen, ...document.frontendScreens] },
          {
            type: "Research",
            title: `Added frontend screen: "${screen.name}"`,
            description: `${screen.status} / ${screen.route || "No route"}`,
            relatedObjectId: screen.id,
          },
        ),
      ),
    );
    return screen.id;
  },
  updateFrontendScreen: (id, patch) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            frontendScreens: document.frontendScreens.map((screen) =>
              screen.id === id
                ? {
                    ...normalizeFrontendLinks(screen, patch),
                    flowIds: patch.flowIds ? uniqueIds(patch.flowIds) : screen.flowIds,
                    componentIds: patch.componentIds ? uniqueIds(patch.componentIds) : screen.componentIds,
                    stateIds: patch.stateIds ? uniqueIds(patch.stateIds) : screen.stateIds,
                  }
                : screen,
            ),
          },
          {
            type: "Research",
            title: "Updated frontend screen",
            description: patch.name ?? patch.status ?? "Screen changed",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  deleteFrontendScreen: (id) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            frontendScreens: document.frontendScreens.filter((screen) => screen.id !== id),
            frontendComponents: document.frontendComponents.map((component) => ({
              ...component,
              screenIds: component.screenIds.filter((screenId) => screenId !== id),
            })),
            frontendStates: document.frontendStates.map((stateItem) =>
              stateItem.screenId === id ? { ...stateItem, screenId: undefined } : stateItem,
            ),
          },
          {
            type: "Research",
            title: "Deleted frontend screen",
            description: "Removed screen definition",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  addFrontendFlow: (input) => {
    const createdAt = nowIso();
    const flow: FrontendFlow = {
      ...frontendBaseRecord({ id: uid("fe_flow"), ...input, createdAt }),
      name: input.name,
      entryScreenId: input.entryScreenId,
      exitScreenId: input.exitScreenId,
      trigger: input.trigger ?? "",
    };
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          { ...document, frontendFlows: [flow, ...document.frontendFlows] },
          {
            type: "Research",
            title: `Added frontend flow: "${flow.name}"`,
            description: flow.status,
            relatedObjectId: flow.id,
          },
        ),
      ),
    );
    return flow.id;
  },
  updateFrontendFlow: (id, patch) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            frontendFlows: document.frontendFlows.map((flow) =>
              flow.id === id ? normalizeFrontendLinks(flow, patch) : flow,
            ),
          },
          {
            type: "Research",
            title: "Updated frontend flow",
            description: patch.name ?? patch.status ?? "Flow changed",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  deleteFrontendFlow: (id) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            frontendFlows: document.frontendFlows.filter((flow) => flow.id !== id),
            frontendScreens: document.frontendScreens.map((screen) => ({
              ...screen,
              flowIds: screen.flowIds.filter((flowId) => flowId !== id),
            })),
          },
          {
            type: "Research",
            title: "Deleted frontend flow",
            description: "Removed flow definition",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  addFrontendComponent: (input) => {
    const createdAt = nowIso();
    const component: FrontendComponent = {
      ...frontendBaseRecord({ id: uid("fe_component"), ...input, createdAt }),
      name: input.name,
      role: input.role ?? "",
      maturity: input.maturity ?? input.status ?? "Planned",
      tokenRefs: input.tokenRefs ?? "",
      behaviorConstraints: input.behaviorConstraints ?? "",
      accessibilityNeeds: input.accessibilityNeeds ?? "",
      screenIds: uniqueIds(input.screenIds ?? []),
    };
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          { ...document, frontendComponents: [component, ...document.frontendComponents] },
          {
            type: "Research",
            title: `Added frontend component: "${component.name}"`,
            description: component.maturity,
            relatedObjectId: component.id,
          },
        ),
      ),
    );
    return component.id;
  },
  updateFrontendComponent: (id, patch) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            frontendComponents: document.frontendComponents.map((component) =>
              component.id === id
                ? {
                    ...normalizeFrontendLinks(component, patch),
                    screenIds: patch.screenIds ? uniqueIds(patch.screenIds) : component.screenIds,
                  }
                : component,
            ),
          },
          {
            type: "Research",
            title: "Updated frontend component",
            description: patch.name ?? patch.maturity ?? "Component changed",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  deleteFrontendComponent: (id) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            frontendComponents: document.frontendComponents.filter((component) => component.id !== id),
            frontendScreens: document.frontendScreens.map((screen) => ({
              ...screen,
              componentIds: screen.componentIds.filter((componentId) => componentId !== id),
            })),
            frontendStates: document.frontendStates.map((stateItem) =>
              stateItem.componentId === id ? { ...stateItem, componentId: undefined } : stateItem,
            ),
          },
          {
            type: "Research",
            title: "Deleted frontend component",
            description: "Removed component definition",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  addFrontendState: (input) => {
    const createdAt = nowIso();
    const stateItem: FrontendStateDefinition = {
      ...frontendBaseRecord({ id: uid("fe_state"), ...input, createdAt }),
      name: input.name,
      kind: input.kind ?? "Loading",
      screenId: input.screenId,
      componentId: input.componentId,
      expectedBehavior: input.expectedBehavior ?? "",
    };
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          { ...document, frontendStates: [stateItem, ...document.frontendStates] },
          {
            type: "Research",
            title: `Added frontend state: "${stateItem.name}"`,
            description: `${stateItem.kind} / ${stateItem.status}`,
            relatedObjectId: stateItem.id,
          },
        ),
      ),
    );
    return stateItem.id;
  },
  updateFrontendState: (id, patch) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            frontendStates: document.frontendStates.map((stateItem) =>
              stateItem.id === id ? normalizeFrontendLinks(stateItem, patch) : stateItem,
            ),
          },
          {
            type: "Research",
            title: "Updated frontend state",
            description: patch.name ?? patch.kind ?? "State changed",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  deleteFrontendState: (id) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            frontendStates: document.frontendStates.filter((stateItem) => stateItem.id !== id),
            frontendScreens: document.frontendScreens.map((screen) => ({
              ...screen,
              stateIds: screen.stateIds.filter((stateId) => stateId !== id),
            })),
          },
          {
            type: "Research",
            title: "Deleted frontend state",
            description: "Removed state definition",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  addFrontendVisualSystemItem: (input) => {
    const createdAt = nowIso();
    const item: FrontendVisualSystemItem = {
      ...frontendBaseRecord({ id: uid("fe_visual"), ...input, createdAt }),
      name: input.name,
      kind: input.kind ?? "Token",
      value: input.value ?? "",
      usage: input.usage ?? "",
    };
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          { ...document, frontendVisualSystemItems: [item, ...document.frontendVisualSystemItems] },
          {
            type: "Research",
            title: `Added visual-system item: "${item.name}"`,
            description: `${item.kind} / ${item.status}`,
            relatedObjectId: item.id,
          },
        ),
      ),
    );
    return item.id;
  },
  updateFrontendVisualSystemItem: (id, patch) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            frontendVisualSystemItems: document.frontendVisualSystemItems.map((item) =>
              item.id === id ? normalizeFrontendLinks(item, patch) : item,
            ),
          },
          {
            type: "Research",
            title: "Updated visual-system item",
            description: patch.name ?? patch.kind ?? "Visual-system item changed",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  deleteFrontendVisualSystemItem: (id) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            frontendVisualSystemItems: document.frontendVisualSystemItems.filter((item) => item.id !== id),
          },
          {
            type: "Research",
            title: "Deleted visual-system item",
            description: "Removed visual-system record",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  addFrontendAccessibilityCheck: (input) => {
    const createdAt = nowIso();
    const check: FrontendAccessibilityCheck = {
      ...frontendBaseRecord({ id: uid("fe_a11y"), status: input.status ?? "Missing", ...input, createdAt }),
      title: input.title,
      pattern: input.pattern ?? "General",
      severity: input.severity ?? "Medium",
    };
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          { ...document, frontendAccessibilityChecks: [check, ...document.frontendAccessibilityChecks] },
          {
            type: "Research",
            title: `Added accessibility check: "${check.title}"`,
            description: `${check.severity} / ${check.status}`,
            relatedObjectId: check.id,
          },
        ),
      ),
    );
    return check.id;
  },
  updateFrontendAccessibilityCheck: (id, patch) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            frontendAccessibilityChecks: document.frontendAccessibilityChecks.map((check) =>
              check.id === id ? normalizeFrontendLinks(check, patch) : check,
            ),
          },
          {
            type: "Research",
            title: "Updated accessibility check",
            description: patch.title ?? patch.status ?? "Accessibility check changed",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  deleteFrontendAccessibilityCheck: (id) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            frontendAccessibilityChecks: document.frontendAccessibilityChecks.filter((check) => check.id !== id),
          },
          {
            type: "Research",
            title: "Deleted accessibility check",
            description: "Removed frontend accessibility check",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  addFrontendPerformanceSignal: (input) => {
    const createdAt = nowIso();
    const signal: FrontendPerformanceSignal = {
      ...frontendBaseRecord({ id: uid("fe_perf"), ...input, createdAt }),
      title: input.title,
      kind: input.kind ?? "Instrumentation",
      budget: input.budget ?? "",
      currentValue: input.currentValue ?? "",
      measurementState: input.measurementState ?? "Assumed",
    };
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          { ...document, frontendPerformanceSignals: [signal, ...document.frontendPerformanceSignals] },
          {
            type: "Research",
            title: `Added performance signal: "${signal.title}"`,
            description: `${signal.kind} / ${signal.measurementState}`,
            relatedObjectId: signal.id,
          },
        ),
      ),
    );
    return signal.id;
  },
  updateFrontendPerformanceSignal: (id, patch) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            frontendPerformanceSignals: document.frontendPerformanceSignals.map((signal) =>
              signal.id === id ? normalizeFrontendLinks(signal, patch) : signal,
            ),
          },
          {
            type: "Research",
            title: "Updated performance signal",
            description: patch.title ?? patch.kind ?? "Performance signal changed",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  deleteFrontendPerformanceSignal: (id) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            frontendPerformanceSignals: document.frontendPerformanceSignals.filter((signal) => signal.id !== id),
          },
          {
            type: "Research",
            title: "Deleted performance signal",
            description: "Removed frontend performance signal",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  acceptFrontendSuggestion: (suggestion) => {
    if (suggestion.kind === "screen") {
      return get().addFrontendScreen({
        name: suggestion.title,
        purpose: suggestion.detail,
        status: suggestion.status,
        sourceType: suggestion.sourceType,
        linkedNodeIds: suggestion.linkedNodeIds,
      });
    }
    if (suggestion.kind === "state") {
      return get().addFrontendState({
        name: suggestion.title,
        expectedBehavior: suggestion.detail,
        status: suggestion.status,
        sourceType: suggestion.sourceType,
        linkedNodeIds: suggestion.linkedNodeIds,
      });
    }
    if (suggestion.kind === "accessibility") {
      return get().addFrontendAccessibilityCheck({
        title: suggestion.title,
        pattern: suggestion.title,
        notes: suggestion.detail,
        status: suggestion.status,
        sourceType: suggestion.sourceType,
        linkedNodeIds: suggestion.linkedNodeIds,
      });
    }
    if (suggestion.kind === "performance") {
      return get().addFrontendPerformanceSignal({
        title: suggestion.title,
        kind: suggestion.title.includes("LCP") ? "LCP" : suggestion.title.includes("INP") ? "INP" : suggestion.title.includes("CLS") ? "CLS" : "Instrumentation",
        notes: suggestion.detail,
        status: suggestion.status,
        sourceType: suggestion.sourceType,
        linkedNodeIds: suggestion.linkedNodeIds,
      });
    }
    return get().addFrontendVisualSystemItem({
      name: suggestion.title,
      kind: "Token",
      usage: suggestion.detail,
      status: suggestion.status,
      sourceType: suggestion.sourceType,
      linkedNodeIds: suggestion.linkedNodeIds,
    });
  },
  addBackendHostingRequirement: (input) => {
    const createdAt = nowIso();
    const requirement: BackendHostingRequirement = {
      ...backendBaseRecord({
        id: uid("backend_req"),
        status: input.status,
        sourceType: input.sourceType,
        lastUpdatedAt: input.lastUpdatedAt,
        linkedNodeIds: input.linkedNodeIds,
        evidenceUrl: input.evidenceUrl,
        environment: input.environment ?? "Production",
        notes: input.notes,
        createdAt,
      }),
      title: input.title,
      group: input.group ?? "Runtime",
      requiredForProduction: input.requiredForProduction ?? true,
      owner: input.owner ?? "",
    };
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            backendHostingRequirements: [
              requirement,
              ...document.backendHostingRequirements,
            ],
          },
          {
            type: "Research",
            title: `Added backend requirement: "${requirement.title}"`,
            description: `${requirement.group} / ${requirement.status}`,
            relatedObjectId: requirement.id,
          },
        ),
      ),
    );
    return requirement.id;
  },
  updateBackendHostingRequirement: (id, patch) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            backendHostingRequirements: document.backendHostingRequirements.map(
              (requirement) =>
                requirement.id === id
                  ? {
                      ...requirement,
                      ...patch,
                      linkedNodeIds: patch.linkedNodeIds
                        ? uniqueIds(patch.linkedNodeIds)
                        : requirement.linkedNodeIds,
                      lastUpdatedAt: nowIso(),
                      updatedAt: nowIso(),
                    }
                  : requirement,
            ),
          },
          {
            type: "Research",
            title: "Updated backend requirement",
            description: patch.status ?? patch.title ?? "Requirement changed",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  deleteBackendHostingRequirement: (id) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            backendHostingRequirements: document.backendHostingRequirements.filter(
              (requirement) => requirement.id !== id,
            ),
          },
          {
            type: "Research",
            title: "Deleted backend requirement",
            description: "Removed hosting requirement",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  addBackendProviderEstimate: (input) => {
    const createdAt = nowIso();
    const estimate: BackendProviderEstimate = {
      ...backendBaseRecord({
        id: uid("backend_cost"),
        status: input.status ?? "Planned",
        sourceType: input.sourceType,
        lastUpdatedAt: input.lastUpdatedAt,
        linkedNodeIds: input.linkedNodeIds,
        evidenceUrl: input.evidenceUrl,
        environment: input.environment ?? "Production",
        notes: input.notes,
        createdAt,
      }),
      provider: input.provider,
      costArea: input.costArea,
      low: input.low ?? 0,
      expected: input.expected ?? 0,
      high: input.high ?? 0,
      assumptions: input.assumptions ?? "",
      recommended: input.recommended ?? false,
      recommendationReason: input.recommendationReason ?? "",
    };
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            backendProviderEstimates: [
              estimate,
              ...document.backendProviderEstimates,
            ],
          },
          {
            type: "Research",
            title: `Added backend cost estimate: "${estimate.provider}"`,
            description: `${estimate.costArea} / ${formatCostDescription(estimate.expected)}`,
            relatedObjectId: estimate.id,
          },
        ),
      ),
    );
    return estimate.id;
  },
  updateBackendProviderEstimate: (id, patch) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            backendProviderEstimates: document.backendProviderEstimates.map(
              (estimate) =>
                estimate.id === id
                  ? {
                      ...estimate,
                      ...patch,
                      linkedNodeIds: patch.linkedNodeIds
                        ? uniqueIds(patch.linkedNodeIds)
                        : estimate.linkedNodeIds,
                      lastUpdatedAt: nowIso(),
                      updatedAt: nowIso(),
                    }
                  : estimate,
            ),
          },
          {
            type: "Research",
            title: "Updated backend cost estimate",
            description:
              patch.provider ?? patch.costArea ?? "Provider cost changed",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  deleteBackendProviderEstimate: (id) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            backendProviderEstimates: document.backendProviderEstimates.filter(
              (estimate) => estimate.id !== id,
            ),
          },
          {
            type: "Research",
            title: "Deleted backend cost estimate",
            description: "Removed provider estimate row",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  addBackendSecurityCheck: (input) => {
    const createdAt = nowIso();
    const check: BackendSecurityCheck = {
      ...backendBaseRecord({
        id: uid("backend_security"),
        status: input.status ?? "Missing",
        sourceType: input.sourceType,
        lastUpdatedAt: input.lastUpdatedAt,
        linkedNodeIds: input.linkedNodeIds,
        evidenceUrl: input.evidenceUrl,
        environment: input.environment ?? "Production",
        notes: input.notes,
        createdAt,
      }),
      title: input.title,
      control: input.control ?? "General",
      severity: input.severity ?? "Medium",
      loggingCoverage: input.loggingCoverage ?? false,
    };
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            backendSecurityChecks: [check, ...document.backendSecurityChecks],
          },
          {
            type: "Research",
            title: `Added backend security check: "${check.title}"`,
            description: `${check.severity} / ${check.status}`,
            relatedObjectId: check.id,
          },
        ),
      ),
    );
    return check.id;
  },
  updateBackendSecurityCheck: (id, patch) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            backendSecurityChecks: document.backendSecurityChecks.map((check) =>
              check.id === id
                ? {
                    ...check,
                    ...patch,
                    linkedNodeIds: patch.linkedNodeIds
                      ? uniqueIds(patch.linkedNodeIds)
                      : check.linkedNodeIds,
                    lastUpdatedAt: nowIso(),
                    updatedAt: nowIso(),
                  }
                : check,
            ),
          },
          {
            type: "Research",
            title: "Updated backend security check",
            description: patch.status ?? patch.title ?? "Security check changed",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  deleteBackendSecurityCheck: (id) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            backendSecurityChecks: document.backendSecurityChecks.filter(
              (check) => check.id !== id,
            ),
          },
          {
            type: "Research",
            title: "Deleted backend security check",
            description: "Removed backend security evidence",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  addBackendStorageProfile: (input) => {
    const createdAt = nowIso();
    const profile: BackendStorageProfile = {
      ...backendBaseRecord({
        id: uid("backend_storage"),
        status: input.status ?? "Planned",
        sourceType: input.sourceType,
        lastUpdatedAt: input.lastUpdatedAt,
        linkedNodeIds: input.linkedNodeIds,
        evidenceUrl: input.evidenceUrl,
        environment: input.environment ?? "Production",
        notes: input.notes,
        createdAt,
      }),
      label: input.label,
      kind: input.kind ?? "Database",
      sizeGb: input.sizeGb,
      dailyGrowthGb: input.dailyGrowthGb,
    };
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            backendStorageProfiles: [
              profile,
              ...document.backendStorageProfiles,
            ],
          },
          {
            type: "Research",
            title: `Added backend storage profile: "${profile.label}"`,
            description: `${profile.kind} / ${profile.sourceType}`,
            relatedObjectId: profile.id,
          },
        ),
      ),
    );
    return profile.id;
  },
  updateBackendStorageProfile: (id, patch) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            backendStorageProfiles: document.backendStorageProfiles.map(
              (profile) =>
                profile.id === id
                  ? {
                      ...profile,
                      ...patch,
                      linkedNodeIds: patch.linkedNodeIds
                        ? uniqueIds(patch.linkedNodeIds)
                        : profile.linkedNodeIds,
                      lastUpdatedAt: nowIso(),
                      updatedAt: nowIso(),
                    }
                  : profile,
            ),
          },
          {
            type: "Research",
            title: "Updated backend storage profile",
            description: patch.label ?? patch.kind ?? "Storage profile changed",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  deleteBackendStorageProfile: (id) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            backendStorageProfiles: document.backendStorageProfiles.filter(
              (profile) => profile.id !== id,
            ),
          },
          {
            type: "Research",
            title: "Deleted backend storage profile",
            description: "Removed data footprint row",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  addBackendUsageSnapshot: (input = {}) => {
    const createdAt = nowIso();
    const snapshot: BackendUsageSnapshot = {
      ...backendBaseRecord({
        id: uid("backend_usage"),
        status: input.status ?? "Planned",
        sourceType: input.sourceType,
        lastUpdatedAt: input.lastUpdatedAt,
        linkedNodeIds: input.linkedNodeIds,
        evidenceUrl: input.evidenceUrl,
        environment: input.environment ?? "Production",
        notes: input.notes,
        createdAt,
      }),
      kind: input.kind ?? "Estimate",
      requestsPerMinute: input.requestsPerMinute,
      activeUsers: input.activeUsers,
      jobRuns: input.jobRuns,
      queueDepth: input.queueDepth,
      apiErrorRate: input.apiErrorRate,
      latencyP95Ms: input.latencyP95Ms,
      saturationPercent: input.saturationPercent,
    };
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            backendUsageSnapshots: [
              snapshot,
              ...document.backendUsageSnapshots,
            ],
          },
          {
            type: "Research",
            title: "Added backend usage snapshot",
            description: `${snapshot.kind} / ${snapshot.sourceType}`,
            relatedObjectId: snapshot.id,
          },
        ),
      ),
    );
    return snapshot.id;
  },
  updateBackendUsageSnapshot: (id, patch) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            backendUsageSnapshots: document.backendUsageSnapshots.map(
              (snapshot) =>
                snapshot.id === id
                  ? {
                      ...snapshot,
                      ...patch,
                      linkedNodeIds: patch.linkedNodeIds
                        ? uniqueIds(patch.linkedNodeIds)
                        : snapshot.linkedNodeIds,
                      lastUpdatedAt: nowIso(),
                      updatedAt: nowIso(),
                    }
                  : snapshot,
            ),
          },
          {
            type: "Research",
            title: "Updated backend usage snapshot",
            description: patch.kind ?? "Usage snapshot changed",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  deleteBackendUsageSnapshot: (id) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            backendUsageSnapshots: document.backendUsageSnapshots.filter(
              (snapshot) => snapshot.id !== id,
            ),
          },
          {
            type: "Research",
            title: "Deleted backend usage snapshot",
            description: "Removed usage snapshot",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  addBackendReliabilitySignal: (input) => {
    const createdAt = nowIso();
    const signal: BackendReliabilitySignal = {
      ...backendBaseRecord({
        id: uid("backend_reliability"),
        status: input.status ?? "Planned",
        sourceType: input.sourceType,
        lastUpdatedAt: input.lastUpdatedAt,
        linkedNodeIds: input.linkedNodeIds,
        evidenceUrl: input.evidenceUrl,
        environment: input.environment ?? "Production",
        notes: input.notes,
        createdAt,
      }),
      title: input.title,
      kind: input.kind ?? "Health checks",
      value: input.value ?? "",
    };
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            backendReliabilitySignals: [
              signal,
              ...document.backendReliabilitySignals,
            ],
          },
          {
            type: "Research",
            title: `Added backend reliability signal: "${signal.title}"`,
            description: `${signal.kind} / ${signal.status}`,
            relatedObjectId: signal.id,
          },
        ),
      ),
    );
    return signal.id;
  },
  updateBackendReliabilitySignal: (id, patch) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            backendReliabilitySignals: document.backendReliabilitySignals.map(
              (signal) =>
                signal.id === id
                  ? {
                      ...signal,
                      ...patch,
                      linkedNodeIds: patch.linkedNodeIds
                        ? uniqueIds(patch.linkedNodeIds)
                        : signal.linkedNodeIds,
                      lastUpdatedAt: nowIso(),
                      updatedAt: nowIso(),
                    }
                  : signal,
            ),
          },
          {
            type: "Research",
            title: "Updated backend reliability signal",
            description: patch.title ?? patch.kind ?? "Reliability signal changed",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  deleteBackendReliabilitySignal: (id) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            backendReliabilitySignals: document.backendReliabilitySignals.filter(
              (signal) => signal.id !== id,
            ),
          },
          {
            type: "Research",
            title: "Deleted backend reliability signal",
            description: "Removed reliability signal",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  updateRole: (id, patch) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            roles: document.roles.map((role) =>
              role.id === id ? { ...role, ...patch } : role,
            ),
          },
          {
            type: "Tasks",
            title: "Updated planning role",
            description: patch.status ?? patch.name ?? "Role details changed",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  addNode: (input) =>
    set((state) =>
      saveWithHistory(state, (document) => {
        const createdAt = nowIso();
        const viewId = input?.viewId ?? "overview";
        const parent = input?.parentNodeId
          ? document.nodes.find(
              (item) =>
                item.id === input.parentNodeId && item.viewId === viewId,
            )
          : undefined;
        const node: WarMapNode = {
          id: uid("node"),
          viewId,
          title: input?.title ?? "New Node",
          description:
            input?.description ?? "Describe this part of the project.",
          category: input?.category ?? "Planning",
          parentNodeId: parent?.id,
          targetViewId: input?.targetViewId,
          targetCategory: input?.targetCategory,
          status: input?.status ?? "In planning",
          shape: input?.shape ?? "rounded",
          size: normalizeNodeSize(input?.size),
          color: input?.color ?? "#35d5ff",
          icon: input?.icon ?? "Box",
          position: {
            x:
              input?.position?.x ??
              (parent
                ? parent.position.x +
                  220 +
                  (document.nodes.filter(
                    (item) =>
                      item.viewId === viewId && item.parentNodeId === parent.id,
                  ).length %
                    3) *
                    26
                : 360 +
                  document.nodes.filter((item) => item.viewId === viewId)
                    .length *
                    22),
            y:
              input?.position?.y ??
              (parent
                ? parent.position.y +
                  (document.nodes.filter(
                    (item) =>
                      item.viewId === viewId && item.parentNodeId === parent.id,
                  ).length -
                    1) *
                    84
                : 180 +
                  document.nodes.filter((item) => item.viewId === viewId)
                    .length *
                    18),
          },
          linkedNoteIds: input?.linkedNoteIds ?? [],
          linkedTaskIds: input?.linkedTaskIds ?? [],
          linkedDecisionIds: input?.linkedDecisionIds ?? [],
          comments: input?.comments ?? "",
          createdAt,
          updatedAt: createdAt,
        };
        return appendActivity(
          { ...document, nodes: [...document.nodes, node] },
          {
            type: "WarMap changes",
            eventKind: "WarMap",
            title: `Added WarMap node: "${node.title}"`,
            description: `${node.category} / ${viewId}`,
            summary: `Added node to ${viewId}`,
            category: node.targetCategory ?? node.category,
            relatedObjectId: node.id,
            entities: [{ kind: "node", id: node.id, label: node.title }],
            after: auditFields(node),
          },
        );
      }),
    ),
  setNodeParent: (id, parentNodeId) =>
    set((state) =>
      saveMutation(state, (document) => {
        const target = document.nodes.find((node) => node.id === id);
        if (!target) return document;
        if (parentNodeId === id) return document;
        const parent = parentNodeId
          ? document.nodes.find(
              (node) =>
                node.id === parentNodeId && node.viewId === target.viewId,
            )
          : undefined;
        if (parentNodeId && !parent) return document;
        return appendActivity(
          {
            ...document,
            nodes: document.nodes.map((node) =>
              node.id === id
                ? {
                    ...node,
                    parentNodeId: parent?.id,
                    updatedAt: nowIso(),
                  }
                : node,
            ),
          },
          {
            type: "WarMap changes",
            title: parentNodeId
              ? "Grouped WarMap node"
              : "Ungrouped WarMap node",
            description: parentNodeId
              ? `Parent: ${parentNodeId}`
              : "Moved node to top level",
            relatedObjectId: id,
          },
        );
      }),
    ),
  updateNode: (id, patch) =>
    set((state) =>
      saveMutation(state, (document) => {
        const previousNode = document.nodes.find((node) => node.id === id);
        if (!previousNode) return document;
        const nextPatch: Partial<WarMapNode> = {
          ...patch,
          ...(patch.size ? { size: normalizeNodeSize(patch.size) } : {}),
        };
        return appendActivity(
          {
            ...document,
            nodes: document.nodes.map((node) =>
              node.id === id
                ? { ...node, ...nextPatch, updatedAt: nowIso() }
                : node,
            ),
          },
          {
            type: "WarMap changes",
            eventKind: "WarMap",
            coalesceKey: `node:${id}:edit`,
            title: "Edited WarMap node",
            description:
              nextPatch.title ?? nextPatch.status ?? "Node details changed",
            summary: summarizePatch("WarMap node", previousNode, {
              ...previousNode,
              ...nextPatch,
            }),
            category: String(nextPatch.targetCategory ?? nextPatch.category ?? previousNode.targetCategory ?? previousNode.category),
            relatedObjectId: id,
            entities: [
              {
                kind: "node",
                id,
                label: String(nextPatch.title ?? previousNode.title),
              },
            ],
            before: auditFields(previousNode),
            after: auditFields({ ...previousNode, ...nextPatch }),
          },
        );
      }),
    ),
  deleteNode: (id) =>
    set((state) =>
      saveWithHistory(state, (document) => {
        const deletedNode = document.nodes.find((node) => node.id === id);
        if (!deletedNode) return document;
        return appendActivity(
          {
            ...document,
            nodes: document.nodes
              .filter((node) => node.id !== id)
              .map((node) =>
                node.parentNodeId === id
                  ? { ...node, parentNodeId: undefined, updatedAt: nowIso() }
                  : node,
              ),
            notes: document.notes.map((note) =>
              note.linkedNodeIds.includes(id)
                ? {
                    ...note,
                    linkedNodeIds: note.linkedNodeIds.filter(
                      (nodeId) => nodeId !== id,
                    ),
                    updatedAt: nowIso(),
                  }
                : note,
            ),
            edges: document.edges.filter(
              (edge) => edge.source !== id && edge.target !== id,
            ),
            tasks: document.tasks.map((task) =>
              task.linkedNodeId === id
                ? { ...task, linkedNodeId: undefined, updatedAt: nowIso() }
                : task,
            ),
            decisions: document.decisions.map((decision) =>
              decision.linkedNodeId === id
                ? { ...decision, linkedNodeId: undefined, updatedAt: nowIso() }
                : decision,
            ),
            apiRequirements: document.apiRequirements.map((requirement) =>
              requirement.linkedNodeIds.includes(id)
                ? {
                    ...requirement,
                    linkedNodeIds: requirement.linkedNodeIds.filter(
                      (nodeId) => nodeId !== id,
                    ),
                    updatedAt: nowIso(),
                  }
                : requirement,
            ),
            frontendScreens: document.frontendScreens.map((screen) =>
              screen.linkedNodeIds.includes(id)
                ? {
                    ...screen,
                    linkedNodeIds: screen.linkedNodeIds.filter((nodeId) => nodeId !== id),
                    updatedAt: nowIso(),
                    lastUpdatedAt: nowIso(),
                  }
                : screen,
            ),
            frontendFlows: document.frontendFlows.map((flow) =>
              flow.linkedNodeIds.includes(id)
                ? {
                    ...flow,
                    linkedNodeIds: flow.linkedNodeIds.filter((nodeId) => nodeId !== id),
                    updatedAt: nowIso(),
                    lastUpdatedAt: nowIso(),
                  }
                : flow,
            ),
            frontendComponents: document.frontendComponents.map((component) =>
              component.linkedNodeIds.includes(id)
                ? {
                    ...component,
                    linkedNodeIds: component.linkedNodeIds.filter((nodeId) => nodeId !== id),
                    updatedAt: nowIso(),
                    lastUpdatedAt: nowIso(),
                  }
                : component,
            ),
            frontendStates: document.frontendStates.map((stateItem) =>
              stateItem.linkedNodeIds.includes(id)
                ? {
                    ...stateItem,
                    linkedNodeIds: stateItem.linkedNodeIds.filter((nodeId) => nodeId !== id),
                    updatedAt: nowIso(),
                    lastUpdatedAt: nowIso(),
                  }
                : stateItem,
            ),
            frontendVisualSystemItems: document.frontendVisualSystemItems.map((item) =>
              item.linkedNodeIds.includes(id)
                ? {
                    ...item,
                    linkedNodeIds: item.linkedNodeIds.filter((nodeId) => nodeId !== id),
                    updatedAt: nowIso(),
                    lastUpdatedAt: nowIso(),
                  }
                : item,
            ),
            frontendAccessibilityChecks: document.frontendAccessibilityChecks.map((check) =>
              check.linkedNodeIds.includes(id)
                ? {
                    ...check,
                    linkedNodeIds: check.linkedNodeIds.filter((nodeId) => nodeId !== id),
                    updatedAt: nowIso(),
                    lastUpdatedAt: nowIso(),
                  }
                : check,
            ),
            frontendPerformanceSignals: document.frontendPerformanceSignals.map((signal) =>
              signal.linkedNodeIds.includes(id)
                ? {
                    ...signal,
                    linkedNodeIds: signal.linkedNodeIds.filter((nodeId) => nodeId !== id),
                    updatedAt: nowIso(),
                    lastUpdatedAt: nowIso(),
                  }
                : signal,
            ),
            backendHostingRequirements: document.backendHostingRequirements.map((requirement) =>
              requirement.linkedNodeIds.includes(id)
                ? {
                    ...requirement,
                    linkedNodeIds: requirement.linkedNodeIds.filter(
                      (nodeId) => nodeId !== id,
                    ),
                    updatedAt: nowIso(),
                    lastUpdatedAt: nowIso(),
                  }
                : requirement,
            ),
            backendProviderEstimates: document.backendProviderEstimates.map((estimate) =>
              estimate.linkedNodeIds.includes(id)
                ? {
                    ...estimate,
                    linkedNodeIds: estimate.linkedNodeIds.filter(
                      (nodeId) => nodeId !== id,
                    ),
                    updatedAt: nowIso(),
                    lastUpdatedAt: nowIso(),
                  }
                : estimate,
            ),
            backendSecurityChecks: document.backendSecurityChecks.map((check) =>
              check.linkedNodeIds.includes(id)
                ? {
                    ...check,
                    linkedNodeIds: check.linkedNodeIds.filter(
                      (nodeId) => nodeId !== id,
                    ),
                    updatedAt: nowIso(),
                    lastUpdatedAt: nowIso(),
                  }
                : check,
            ),
            backendStorageProfiles: document.backendStorageProfiles.map((profile) =>
              profile.linkedNodeIds.includes(id)
                ? {
                    ...profile,
                    linkedNodeIds: profile.linkedNodeIds.filter(
                      (nodeId) => nodeId !== id,
                    ),
                    updatedAt: nowIso(),
                    lastUpdatedAt: nowIso(),
                  }
                : profile,
            ),
            backendUsageSnapshots: document.backendUsageSnapshots.map((snapshot) =>
              snapshot.linkedNodeIds.includes(id)
                ? {
                    ...snapshot,
                    linkedNodeIds: snapshot.linkedNodeIds.filter(
                      (nodeId) => nodeId !== id,
                    ),
                    updatedAt: nowIso(),
                    lastUpdatedAt: nowIso(),
                  }
                : snapshot,
            ),
            backendReliabilitySignals: document.backendReliabilitySignals.map((signal) =>
              signal.linkedNodeIds.includes(id)
                ? {
                    ...signal,
                    linkedNodeIds: signal.linkedNodeIds.filter(
                      (nodeId) => nodeId !== id,
                    ),
                    updatedAt: nowIso(),
                    lastUpdatedAt: nowIso(),
                  }
                : signal,
            ),
            recycleBin: [
              {
                id: uid("deleted"),
                entityKind: "node" as const,
                entityId: deletedNode.id,
                label: deletedNode.title,
                deletedAt: nowIso(),
                payload: {
                  ...(deletedNode as unknown as Record<string, unknown>),
                  __connectedEdges: document.edges.filter(
                    (edge) => edge.source === id || edge.target === id,
                  ),
                },
              },
              ...document.recycleBin,
            ].slice(0, 100),
          },
          {
            type: "WarMap changes",
            eventKind: "WarMap",
            impact: "High",
            title: "Deleted WarMap node",
            description: "Removed node and its edges",
            summary: `Deleted node "${deletedNode.title}" and connected links`,
            category: deletedNode.targetCategory ?? deletedNode.category,
            relatedObjectId: id,
            entities: [{ kind: "node", id, label: deletedNode.title }],
            before: auditFields(deletedNode),
          },
        );
      }),
    ),
  setNodePosition: (id, position) =>
    set((state) =>
      saveMutation(state, (document) => ({
        ...document,
        nodes: document.nodes.map((node) =>
          node.id === id ? { ...node, position, updatedAt: nowIso() } : node,
        ),
        project: { ...document.project, updatedAt: nowIso() },
      })),
    ),
  addEdge: (source, target, sourceHandle, targetHandle, waypoints) =>
    set((state) =>
      saveWithHistory(state, (document) => {
        const sourceNode = document.nodes.find((node) => node.id === source);
        const targetNode = document.nodes.find((node) => node.id === target);
        if (!sourceNode || !targetNode) return document;
        if (sourceNode.viewId !== targetNode.viewId) return document;
        const viewId = sourceNode.viewId;
        const edge: WarMapEdge = {
          id: uid("edge"),
          viewId,
          source,
          target,
          sourceHandle,
          targetHandle,
          waypoints: waypoints?.length ? waypoints : undefined,
          type: waypoints?.length ? "freehand" : undefined,
        };
        return appendActivity(
          { ...document, edges: [...document.edges, edge] },
          {
            type: "WarMap changes",
            eventKind: "WarMap",
            title: "Connected WarMap nodes",
            description: `${source} -> ${target}`,
            summary: `${sourceNode.title} -> ${targetNode.title}`,
            relatedObjectId: edge.id,
            entities: [
              { kind: "edge", id: edge.id, label: "WarMap connection" },
              { kind: "node", id: sourceNode.id, label: sourceNode.title },
              { kind: "node", id: targetNode.id, label: targetNode.title },
            ],
            after: edge as unknown as Record<string, unknown>,
          },
        );
      }),
    ),
  pasteNodes: (input) => {
    const targetViewId = input.targetViewId ?? "overview";
    const offset = input.offset ?? { x: 48, y: 48 };
    const pastedIds: string[] = [];

    set((state) =>
      saveWithHistory(state, (document) => {
        if (!input.nodes.length) return document;

        const createdAt = nowIso();
        const idMap = new Map(input.nodes.map((node) => [node.id, uid("node")] as const));
        const copiedIds = new Set(input.nodes.map((node) => node.id));
        const nodes = input.nodes.map((node) => {
          const id = idMap.get(node.id) ?? uid("node");
          pastedIds.push(id);
          return {
            ...node,
            id,
            viewId: targetViewId,
            parentNodeId: node.parentNodeId && copiedIds.has(node.parentNodeId)
              ? idMap.get(node.parentNodeId)
              : undefined,
            targetViewId: undefined,
            position: {
              x: Math.round(node.position.x + offset.x),
              y: Math.round(node.position.y + offset.y),
            },
            createdAt,
            updatedAt: createdAt,
          };
        });

        const edges = input.edges
          .map((edge) => {
            const source = idMap.get(edge.source);
            const target = idMap.get(edge.target);
            if (!source || !target) return undefined;
            return {
              ...edge,
              id: uid("edge"),
              viewId: targetViewId,
              source,
              target,
            };
          })
          .filter((edge): edge is WarMapEdge => Boolean(edge));

        return appendActivity(
          {
            ...document,
            nodes: [...document.nodes, ...nodes],
            edges: [...document.edges, ...edges],
          },
          {
            type: "WarMap changes",
            title: `Pasted ${nodes.length} WarMap node${nodes.length === 1 ? "" : "s"}`,
            description: `${edges.length} copied connection${edges.length === 1 ? "" : "s"}`,
            relatedObjectId: nodes[0]?.id,
          },
        );
      }),
    );

    return pastedIds;
  },
  deleteEdge: (id) =>
    set((state) =>
      saveWithHistory(state, (document) => {
        const deletedEdge = document.edges.find((edge) => edge.id === id);
        if (!deletedEdge) return document;
        return appendActivity(
          {
            ...document,
            edges: document.edges.filter((edge) => edge.id !== id),
            recycleBin: [
              {
                id: uid("deleted"),
                entityKind: "edge" as const,
              entityId: deletedEdge.id,
                label: "WarMap connection",
                deletedAt: nowIso(),
                payload: deletedEdge as unknown as Record<string, unknown>,
              },
              ...document.recycleBin,
            ].slice(0, 100),
          },
          {
            type: "WarMap changes",
            eventKind: "WarMap",
            impact: "High",
            title: "Removed connection",
            description: `Deleted edge ${id}`,
            summary: `Removed ${deletedEdge.source} -> ${deletedEdge.target}`,
            relatedObjectId: id,
            entities: [{ kind: "edge", id, label: "WarMap connection" }],
            before: deletedEdge as unknown as Record<string, unknown>,
          },
        );
      }),
    ),
  pushHistory: () =>
    set((state) => ({
      undoStack: [
        ...state.undoStack,
        { nodes: state.nodes, edges: state.edges },
      ].slice(-50),
      redoStack: [],
    })),
  undo: () =>
    set((state) => {
      if (!state.undoStack.length) return {};
      const prev = state.undoStack[state.undoStack.length - 1];
      const next = {
        ...toDocument(state),
        nodes: prev.nodes,
        edges: prev.edges,
      };
      const projectPatch = persistActiveProject(state, next);
      return {
        ...next,
        ...projectPatch,
        undoStack: state.undoStack.slice(0, -1),
        redoStack: [
          ...state.redoStack,
          { nodes: state.nodes, edges: state.edges },
        ].slice(-50),
      };
    }),
  redo: () =>
    set((state) => {
      if (!state.redoStack.length) return {};
      const snap = state.redoStack[state.redoStack.length - 1];
      const next = {
        ...toDocument(state),
        nodes: snap.nodes,
        edges: snap.edges,
      };
      const projectPatch = persistActiveProject(state, next);
      return {
        ...next,
        ...projectPatch,
        redoStack: state.redoStack.slice(0, -1),
        undoStack: [
          ...state.undoStack,
          { nodes: state.nodes, edges: state.edges },
        ].slice(-50),
      };
    }),
  linkNoteToNode: (noteId, nodeId) =>
    set((state) =>
      saveMutation(state, (document) => {
        const noteExists = document.notes.some((note) => note.id === noteId);
        const nodeExists = document.nodes.some((node) => node.id === nodeId);
        if (!noteExists || !nodeExists) return document;

        return appendActivity(
          {
            ...document,
            notes: document.notes.map((note) =>
              note.id === noteId
                ? {
                    ...note,
                    linkedNodeIds: Array.from(
                      new Set([...note.linkedNodeIds, nodeId]),
                    ),
                    updatedAt: nowIso(),
                  }
                : note,
            ),
            nodes: document.nodes.map((node) =>
              node.id === nodeId
                ? {
                    ...node,
                    linkedNoteIds: Array.from(
                      new Set([...node.linkedNoteIds, noteId]),
                    ),
                    updatedAt: nowIso(),
                  }
                : node,
            ),
          },
          {
            type: "Notes",
            title: "Linked note to WarMap node",
            description: "Manual link created",
            relatedObjectId: noteId,
          },
        );
      }),
    ),
  unlinkNoteFromNode: (noteId, nodeId) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            notes: document.notes.map((note) =>
              note.id === noteId
                ? {
                    ...note,
                    linkedNodeIds: note.linkedNodeIds.filter(
                      (linkedNodeId) => linkedNodeId !== nodeId,
                    ),
                    updatedAt: nowIso(),
                  }
                : note,
            ),
            nodes: document.nodes.map((node) =>
              node.id === nodeId
                ? {
                    ...node,
                    linkedNoteIds: node.linkedNoteIds.filter(
                      (linkedNoteId) => linkedNoteId !== noteId,
                    ),
                    updatedAt: nowIso(),
                  }
                : node,
            ),
          },
          {
            type: "Notes",
            title: "Unlinked note from WarMap node",
            description: "Manual link removed",
            relatedObjectId: noteId,
          },
        ),
      ),
    ),
  linkNoteToTask: (noteId, taskId) =>
    set((state) =>
      saveMutation(state, (document) => {
        const noteExists = document.notes.some((note) => note.id === noteId);
        const taskExists = document.tasks.some((task) => task.id === taskId);
        if (!noteExists || !taskExists) return document;

        return appendActivity(
          {
            ...document,
            notes: document.notes.map((note) =>
              note.id === noteId
                ? {
                    ...note,
                    linkedTaskIds: Array.from(
                      new Set([...note.linkedTaskIds, taskId]),
                    ),
                    updatedAt: nowIso(),
                  }
                : note,
            ),
            tasks: document.tasks.map((task) =>
              task.id === taskId
                ? {
                    ...task,
                    linkedNoteIds: Array.from(
                      new Set([...task.linkedNoteIds, noteId]),
                    ),
                    updatedAt: nowIso(),
                  }
                : task,
            ),
          },
          {
            type: "Notes",
            title: "Linked note to task",
            description: "Manual link created",
            relatedObjectId: noteId,
          },
        );
      }),
    ),
  unlinkNoteFromTask: (noteId, taskId) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            notes: document.notes.map((note) =>
              note.id === noteId
                ? {
                    ...note,
                    linkedTaskIds: note.linkedTaskIds.filter(
                      (linkedTaskId) => linkedTaskId !== taskId,
                    ),
                    updatedAt: nowIso(),
                  }
                : note,
            ),
            tasks: document.tasks.map((task) =>
              task.id === taskId
                ? {
                    ...task,
                    linkedNoteIds: task.linkedNoteIds.filter(
                      (linkedNoteId) => linkedNoteId !== noteId,
                    ),
                    updatedAt: nowIso(),
                  }
                : task,
            ),
          },
          {
            type: "Notes",
            title: "Unlinked note from task",
            description: "Manual link removed",
            relatedObjectId: noteId,
          },
        ),
      ),
    ),
  linkNoteToDecision: (noteId, decisionId) =>
    set((state) =>
      saveMutation(state, (document) => {
        const noteExists = document.notes.some((note) => note.id === noteId);
        const decisionExists = document.decisions.some(
          (decision) => decision.id === decisionId,
        );
        if (!noteExists || !decisionExists) return document;

        return appendActivity(
          {
            ...document,
            decisions: document.decisions.map((decision) =>
              decision.id === decisionId
                ? {
                    ...decision,
                    linkedNoteIds: Array.from(
                      new Set([...decision.linkedNoteIds, noteId]),
                    ),
                    updatedAt: nowIso(),
                  }
                : decision,
            ),
          },
          {
            type: "Notes",
            title: "Linked note to decision",
            description: "Manual link created",
            relatedObjectId: noteId,
          },
        );
      }),
    ),
  unlinkNoteFromDecision: (noteId, decisionId) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            decisions: document.decisions.map((decision) =>
              decision.id === decisionId
                ? {
                    ...decision,
                    linkedNoteIds: decision.linkedNoteIds.filter(
                      (linkedNoteId) => linkedNoteId !== noteId,
                    ),
                    updatedAt: nowIso(),
                  }
                : decision,
            ),
          },
          {
            type: "Notes",
            title: "Unlinked note from decision",
            description: "Manual link removed",
            relatedObjectId: noteId,
          },
        ),
      ),
    ),
}));

export type { DecisionStatus, NodeStatus, PlanningRole, Priority, TaskStatus };
