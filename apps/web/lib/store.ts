"use client";

import { create } from "zustand";
import { documentSchema, projectIndexSchema } from "./schemas";
import { starterDocument } from "./starter-data";
import {
  ActivityEvent,
  ActivityFilter,
  ApiRequirement,
  ApiRequirementSuggestion,
  ApiResearchItem,
  defaultWarMapViews,
  CaptureType,
  defaultWorkspaceLayout,
  Decision,
  DecisionStatus,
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
  Task,
  TaskStatus,
  WarMapEdge,
  WarMapNode,
  WarMapViewId,
  WarRoomDocument,
} from "./types";
import { nowIso, uid } from "./utils";
import {
  deleteRawProjectDocument,
  loadRawDocument,
  loadRawProjectDocument,
  loadRawProjectIndex,
  saveRawProjectDocument,
  saveRawProjectIndex,
} from "./storage-adapter";
import { normalizeNodeSize } from "./node-size";

const legacyStorageKey = "dev-warroom-document-v1";
const projectIndexKey = "dev-warroom-project-index-v1";
const projectDocumentPrefix = "dev-warroom-project-document-v1:";

function projectDocumentKey(projectId: string) {
  return `${projectDocumentPrefix}${projectId}`;
}

type WarRoomState = WarRoomDocument & {
  hydrated: boolean;
  projects: ProjectRecord[];
  currentProjectId?: string;
  startMenuOpen: boolean;
  projectSearch: string;
  selectedCategory: NoteCategory;
  activeWarMapViewId: WarMapViewId;
  activeNotebookSurface: NotebookSurfaceId;
  selectedNoteId?: string;
  selectedNodeId?: string;
  noteSearch: string;
  noteTypeFilter: CaptureType | "All";
  activityFilter: ActivityFilter;
  hydrate: () => Promise<void>;
  exportDocument: () => string;
  openProject: (projectId: string) => Promise<void>;
  createProject: (
    input?: Partial<Pick<Project, "name" | "description" | "stage">>,
  ) => Promise<void>;
  duplicateProject: (projectId: string) => Promise<void>;
  importProjectFromJson: (content: string) => Promise<void>;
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
  setActiveWarMapView: (viewId: WarMapViewId) => void;
  openNotebookCategory: (category: NoteCategory) => void;
  setSelectedCategory: (category: NoteCategory) => void;
  setActiveNotebookSurface: (surface: NotebookSurfaceId) => void;
  setSelectedNote: (id?: string) => void;
  setNoteSearch: (value: string) => void;
  setNoteTypeFilter: (value: CaptureType | "All") => void;
  setActivityFilter: (value: ActivityFilter) => void;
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
    selectedCategory: "Original Idea" as NoteCategory,
    activeWarMapViewId: "overview" as WarMapViewId,
    activeNotebookSurface: "WarMap" as NotebookSurfaceId,
    selectedNoteId: undefined,
    selectedNodeId: undefined,
    noteSearch: "",
    noteTypeFilter: "All" as CaptureType | "All",
    activityFilter: "All" as ActivityFilter,
    undoStack: [] as Array<{ nodes: WarMapNode[]; edges: WarMapEdge[] }>,
    redoStack: [] as Array<{ nodes: WarMapNode[]; edges: WarMapEdge[] }>,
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

function parseStoredProjectIndex(raw: string): ProjectIndex | undefined {
  try {
    const parsed = projectIndexSchema.safeParse(JSON.parse(raw));
    return parsed.success ? normalizeProjectIndex(parsed.data) : undefined;
  } catch {
    return undefined;
  }
}

function parseStoredDocument(raw: string): WarRoomDocument | undefined {
  try {
    const parsed = documentSchema.safeParse(JSON.parse(raw));
    return parsed.success ? normalizeDocument(parsed.data) : undefined;
  } catch {
    return undefined;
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

async function persistProjectIndex(index: ProjectIndex) {
  if (typeof window === "undefined") return;
  try {
    await saveRawProjectIndex(
      projectIndexKey,
      JSON.stringify(normalizeProjectIndex(index)),
    );
  } catch (error) {
    console.error("Failed to persist project index", error);
  }
}

async function persistProjectDocument(
  projectId: string,
  document: WarRoomDocument,
) {
  if (typeof window === "undefined") return;
  try {
    await saveRawProjectDocument(
      projectDocumentKey(projectId),
      projectId,
      JSON.stringify(document),
    );
  } catch (error) {
    console.error("Failed to persist WarRoom project", error);
  }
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
    activities: state.activities,
    roles: state.roles,
    layout: state.layout,
  };
}

function normalizeDocument(document: WarRoomDocument): WarRoomDocument {
  const viewsById = new Map([
    ...defaultWarMapViews.map((view) => [view.id, view] as const),
    ...document.warMapViews.map((view) => [view.id, view] as const),
  ]);
  const warMapViews = defaultWarMapViews.map(
    (view) => viewsById.get(view.id) ?? view,
  );

  const viewOffsets: Partial<Record<WarMapViewId, { x: number; y: number }>> = {
    "original-idea": { x: 1080, y: 0 },
    frontend: { x: 0, y: 860 },
    backend: { x: 1080, y: 860 },
    database: { x: 2160, y: 860 },
  };
  const normalizedNodes = document.nodes.map((node) => {
    const sourceViewId = node.viewId ?? "overview";
    const offset = sourceViewId === "overview" ? undefined : viewOffsets[sourceViewId];
    return {
      ...node,
      viewId: "overview" as WarMapViewId,
      targetViewId: undefined,
      size: normalizeNodeSize(node.size),
      position: offset
        ? {
            x: node.position.x + offset.x,
            y: node.position.y + offset.y,
          }
        : node.position,
    };
  });

  return {
    ...document,
    warMapViews,
    nodes: normalizedNodes,
    edges: document.edges.map((edge) => ({
      ...edge,
      viewId: "overview" as WarMapViewId,
    })),
  };
}

function appendActivity(
  document: WarRoomDocument,
  activity: Omit<ActivityEvent, "id" | "timestamp">,
): WarRoomDocument {
  return {
    ...document,
    activities: [
      {
        id: uid("activity"),
        timestamp: nowIso(),
        ...activity,
      },
      ...document.activities,
    ].slice(0, 120),
    project: { ...document.project, updatedAt: nowIso() },
  };
}

function persistActiveProject(
  state: WarRoomState,
  document: WarRoomDocument,
): Partial<Pick<WarRoomState, "projects">> {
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
  void persistProjectDocument(state.currentProjectId, document);
  void persistProjectIndex(index);
  return { projects: index.projects };
}

function saveMutation(
  state: WarRoomState,
  mutate: (document: WarRoomDocument) => WarRoomDocument,
): Partial<WarRoomState> {
  const next = mutate(toDocument(state));
  return { ...next, ...persistActiveProject(state, next) };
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
  const next = {
    ...toDocument(state),
    layout: nextLayout,
    project: { ...state.project, updatedAt: nowIso() },
  };
  return {
    layout: nextLayout,
    project: next.project,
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

async function loadProjectDocument(
  record: ProjectRecord,
): Promise<WarRoomDocument> {
  const raw = await loadRawProjectDocument(
    projectDocumentKey(record.id),
    record.id,
  );
  if (raw) {
    const document = parseStoredDocument(raw);
    if (document) return document;
  }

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

async function loadOrMigrateProjectIndex(): Promise<ProjectIndex> {
  const rawIndex = await loadRawProjectIndex(projectIndexKey);
  if (rawIndex) {
    const index = parseStoredProjectIndex(rawIndex);
    if (index) return index;
  }

  const legacyRaw = await loadRawDocument(legacyStorageKey);
  if (!legacyRaw) return emptyProjectIndex();

  try {
    const parsed = documentSchema.safeParse(JSON.parse(legacyRaw));
    if (!parsed.success) return emptyProjectIndex();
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
    return index;
  } catch {
    return emptyProjectIndex();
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
  noteSearch: "",
  noteTypeFilter: "All",
  activityFilter: "All",
  undoStack: [],
  redoStack: [],
  hydrate: async () => {
    if (typeof window === "undefined") return;
    if (get().hydrated) return;
    const index = await loadOrMigrateProjectIndex();
    if (!index.projects.length || !index.recentProjectId) {
      set({
        ...cloneStarter(),
        ...resetUiState(),
        projects: [],
        currentProjectId: undefined,
        startMenuOpen: true,
        hydrated: true,
      });
      return;
    }
    try {
      const record =
        index.projects.find(
          (project) => project.id === index.recentProjectId,
        ) ?? index.projects[0];
      const next = await loadProjectDocument(record);
      const openedAt = nowIso();
      const openedRecord = projectRecordFromDocument(next, openedAt);
      const nextIndex = withProjectRecord(index, openedRecord);
      void persistProjectIndex(nextIndex);
      set({
        ...next,
        ...resetUiState(),
        projects: nextIndex.projects,
        currentProjectId: openedRecord.id,
        startMenuOpen: false,
        hydrated: true,
      });
    } catch {
      set({
        ...cloneStarter(),
        ...resetUiState(),
        projects: index.projects,
        currentProjectId: undefined,
        startMenuOpen: true,
        hydrated: true,
      });
    }
  },
  exportDocument: () => JSON.stringify(toDocument(get()), null, 2),
  openProject: async (projectId) => {
    const state = get();
    const record = state.projects.find((project) => project.id === projectId);
    if (!record) return;
    const document = await loadProjectDocument(record);
    const openedAt = nowIso();
    const openedRecord = projectRecordFromDocument(document, openedAt);
    const index = withProjectRecord(
      { version: 1, projects: state.projects, recentProjectId: projectId },
      openedRecord,
    );
    void persistProjectIndex(index);
    set({
      ...document,
      ...resetUiState(),
      projects: index.projects,
      currentProjectId: projectId,
      startMenuOpen: false,
      hydrated: true,
    });
  },
  createProject: async (input) => {
    const document = newProjectDocument(input);
    const openedAt = nowIso();
    const record = projectRecordFromDocument(document, openedAt);
    const index = withProjectRecord(
      { version: 1, projects: get().projects, recentProjectId: record.id },
      record,
    );
    await persistProjectDocument(record.id, document);
    await persistProjectIndex(index);
    set({
      ...document,
      ...resetUiState(),
      projects: index.projects,
      currentProjectId: record.id,
      startMenuOpen: false,
      hydrated: true,
    });
  },
  duplicateProject: async (projectId) => {
    const state = get();
    const record = state.projects.find((project) => project.id === projectId);
    if (!record) return;
    const source = await loadProjectDocument(record);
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
    await persistProjectDocument(duplicatedRecord.id, document);
    await persistProjectIndex(index);
    set({
      ...document,
      ...resetUiState(),
      projects: index.projects,
      currentProjectId: duplicatedRecord.id,
      startMenuOpen: false,
      hydrated: true,
    });
  },
  importProjectFromJson: async (content) => {
    let parsed;
    try {
      parsed = documentSchema.safeParse(JSON.parse(content));
    } catch {
      return;
    }
    if (!parsed.success) return;
    const now = nowIso();
    const document = {
      ...normalizeDocument(parsed.data),
      project: {
        ...parsed.data.project,
        id: uid("project"),
        name: parsed.data.project.name || "Imported WarRoom",
        updatedAt: now,
      },
    };
    const record = projectRecordFromDocument(document, now);
    const index = withProjectRecord(
      { version: 1, projects: get().projects, recentProjectId: record.id },
      record,
    );
    await persistProjectDocument(record.id, document);
    await persistProjectIndex(index);
    set({
      ...document,
      ...resetUiState(),
      projects: index.projects,
      currentProjectId: record.id,
      startMenuOpen: false,
      hydrated: true,
    });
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
    await persistProjectIndex(index);
    if (state.currentProjectId === projectId) {
      set({
        ...cloneStarter(),
        ...resetUiState(),
        projects: index.projects,
        currentProjectId: undefined,
        startMenuOpen: true,
        hydrated: true,
      });
      return;
    }
    set({ projects: index.projects });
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
    const document =
      state.currentProjectId === projectId
        ? toDocument(state)
        : await loadProjectDocument(record);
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
    await persistProjectDocument(projectId, nextDocument);
    await persistProjectIndex(index);
    if (state.currentProjectId === projectId) {
      set({ ...nextDocument, projects: index.projects });
      return;
    }
    set({ projects: index.projects });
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
  selectNode: (id) => set({ selectedNodeId: id }),
  setActiveWarMapView: (viewId) =>
    set(() => ({
      activeWarMapViewId: viewId,
      selectedNodeId: undefined,
    })),
  openNotebookCategory: (category) =>
    set(() => ({
      selectedCategory: category,
      activeNotebookSurface: category,
      selectedNoteId: undefined,
      selectedNodeId: undefined,
    })),
  setSelectedCategory: (category) => get().openNotebookCategory(category),
  setActiveNotebookSurface: (surface) =>
    set(() => ({
      activeNotebookSurface: surface,
      selectedCategory: surface === "WarMap" ? get().selectedCategory : surface,
      selectedNoteId: undefined,
      selectedNodeId: undefined,
    })),
  setSelectedNote: (id) => set({ selectedNoteId: id }),
  setNoteSearch: (value) => set({ noteSearch: value }),
  setNoteTypeFilter: (value) => set({ noteTypeFilter: value }),
  setActivityFilter: (value) => set({ activityFilter: value }),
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
            title: `Created note: "${nextNote.title}"`,
            description: nextNote.category,
            relatedObjectId: nextNote.id,
          },
        );
      }),
    );
    return note.id;
  },
  updateNote: (id, patch) =>
    set((state) =>
      saveMutation(state, (document) => {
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
            title: "Updated note",
            description: patch.title ?? "Note details changed",
            relatedObjectId: id,
          },
        );
      }),
    ),
  deleteNote: (id) =>
    set((state) =>
      ({
        ...saveMutation(state, (document) =>
          appendActivity(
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
            },
            {
              type: "Notes",
              title: "Deleted note",
              description: "Removed note and links",
              relatedObjectId: id,
            },
          ),
        ),
        selectedNoteId: state.selectedNoteId === id ? undefined : state.selectedNoteId,
      }),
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
            title: `Created task: "${task.title}"`,
            description: task.status,
            relatedObjectId: task.id,
          },
        );
      }),
    ),
  updateTask: (id, patch) =>
    set((state) =>
      saveMutation(state, (document) => {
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
            title: "Updated task",
            description: patch.status ?? patch.title ?? "Task details changed",
            relatedObjectId: id,
          },
        );
      }),
    ),
  moveTask: (id, patch) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            tasks: document.tasks.map((task) =>
              task.id === id ? { ...task, ...patch, updatedAt: nowIso() } : task,
            ),
          },
          {
            type: "Tasks",
            title: "Moved task",
            description: patch.status ?? patch.assignedRoleId ?? "Task position changed",
            relatedObjectId: id,
          },
        ),
      ),
    ),
  setTaskAgentPacket: (id, patch) =>
    set((state) =>
      saveMutation(state, (document) =>
        appendActivity(
          {
            ...document,
            tasks: document.tasks.map((task) =>
              task.id === id ? { ...task, ...patch, updatedAt: nowIso() } : task,
            ),
          },
          {
            type: "Tasks",
            title: "Updated agent packet",
            description: "Task handoff details changed",
            relatedObjectId: id,
          },
        ),
      ),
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
            title: `Created decision: "${decision.title}"`,
            description: decision.status,
            relatedObjectId: decision.id,
          },
        );
      }),
    ),
  updateDecision: (id, patch) =>
    set((state) =>
      saveMutation(state, (document) => {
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
            title: "Updated decision",
            description:
              patch.status ?? patch.title ?? "Decision details changed",
            relatedObjectId: id,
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
            title: `Added WarMap node: "${node.title}"`,
            description: `${node.category} / ${viewId}`,
            relatedObjectId: node.id,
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
            title: "Updated WarMap node",
            description:
              nextPatch.title ?? nextPatch.status ?? "Node details changed",
            relatedObjectId: id,
          },
        );
      }),
    ),
  deleteNode: (id) =>
    set((state) =>
      saveWithHistory(state, (document) =>
        appendActivity(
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
          },
          {
            type: "WarMap changes",
            title: "Deleted WarMap node",
            description: "Removed node and its edges",
            relatedObjectId: id,
          },
        ),
      ),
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
        const edgeExists = document.edges.some(
          (edge) =>
            edge.viewId === viewId &&
            edge.source === source &&
            edge.target === target,
        );
        if (edgeExists) return document;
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
            title: "Connected WarMap nodes",
            description: `${source} -> ${target}`,
            relatedObjectId: edge.id,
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
      saveWithHistory(state, (document) =>
        appendActivity(
          {
            ...document,
            edges: document.edges.filter((edge) => edge.id !== id),
          },
          {
            type: "WarMap changes",
            title: "Removed connection",
            description: `Deleted edge ${id}`,
            relatedObjectId: id,
          },
        ),
      ),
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
