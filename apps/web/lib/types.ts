export const noteCategories = [
  "Original Idea",
  "Product Vision",
  "Design Notes",
  "Frontend",
  "Backend",
  "Database",
  "APIs & Integrations",
  "Testing",
  "Bugs",
  "Research",
  "Decisions",
  "Version History",
] as const;

export const captureTypes = [
  "Note",
  "Task",
  "Decision",
  "Feature",
  "Bug",
  "Architecture item",
  "Research item",
] as const;
export const taskStatuses = [
  "Backlog",
  "Planned",
  "In Progress",
  "Blocked",
  "Done",
] as const;
export const priorities = ["Low", "Medium", "High", "Critical"] as const;
export const apiRequirementStatuses = [
  "Needed",
  "Obtained",
  "Configured",
  "Blocked",
] as const;
export const apiAuthTypes = [
  "API key",
  "OAuth",
  "Bearer token",
  "Webhook secret",
  "Service account",
  "Unknown",
] as const;
export const apiSourceTypes = [
  "Manual",
  "WarMap signal",
  "AI suggestion",
  "Research",
] as const;
export const riskLevels = ["Low", "Medium", "High"] as const;
export const taskEstimates = ["XS", "S", "M", "L"] as const;
export const nodeStatusOptions = [
  "In planning",
  "Active",
  "Has problems",
  "Being fixed",
  "Completed",
] as const;
export const nodeStatuses = [
  "In planning",
  "Active",
  "Has problems",
  "Being fixed",
  "Completed",
  "Under construction",
  "Blocked",
  "Complete",
] as const;
export const nodeShapes = ["rounded", "square", "pill"] as const;
export const decisionStatuses = ["active", "changed", "rejected"] as const;
export const activityFilters = [
  "All",
  "Notes",
  "Tasks",
  "Decisions",
  "WarMap changes",
  "Bugs",
  "Research",
  "Versions",
] as const;
export const panelIds = [
  "notebook",
  "warmap",
  "planning",
  "activity",
  "nodeDetail",
] as const;
export const workspacePanelIds = [
  "notebook",
  "warmap",
  "planning",
  "activity",
] as const;
export const nodeDetailModes = ["float", "dock", "hidden"] as const;
export const warMapViewIds = [
  "overview",
  "original-idea",
  "frontend",
  "backend",
  "database",
] as const;
export const editableWarMapViewIds = ["overview"] as const;
export const notebookSurfaceIds = ["WarMap", ...noteCategories] as const;

export type NoteCategory = (typeof noteCategories)[number];
export type CaptureType = (typeof captureTypes)[number];
export type TaskStatus = (typeof taskStatuses)[number];
export type Priority = (typeof priorities)[number];
export type ApiRequirementStatus = (typeof apiRequirementStatuses)[number];
export type ApiAuthType = (typeof apiAuthTypes)[number];
export type ApiSourceType = (typeof apiSourceTypes)[number];
export type RiskLevel = (typeof riskLevels)[number];
export type TaskEstimate = (typeof taskEstimates)[number];
export type NodeStatus = (typeof nodeStatuses)[number];
export type NodeShape = (typeof nodeShapes)[number];
export type DecisionStatus = (typeof decisionStatuses)[number];
export type ActivityFilter = (typeof activityFilters)[number];
export type PanelId = (typeof panelIds)[number];
export type WorkspacePanelId = (typeof workspacePanelIds)[number];
export type NodeDetailMode = (typeof nodeDetailModes)[number];
export type WarMapViewId = (typeof warMapViewIds)[number];
export type NotebookSurfaceId = (typeof notebookSurfaceIds)[number];

export type NodeSize = {
  width: number;
  height: number;
};

export type WarMapView = {
  id: WarMapViewId;
  title: string;
  description: string;
  noteCategory?: NoteCategory;
};

export const defaultWarMapViews: WarMapView[] = [
  {
    id: "overview",
    title: "Overview",
    description: "A rough strategic outline of the app.",
  },
  {
    id: "original-idea",
    title: "Idea",
    description: "The first loose sketch of the product idea.",
    noteCategory: "Original Idea",
  },
  {
    id: "frontend",
    title: "Frontend",
    description: "Screens, state, interactions, and UI structure.",
    noteCategory: "Frontend",
  },
  {
    id: "backend",
    title: "Backend",
    description: "APIs, services, jobs, and domain behavior.",
    noteCategory: "Backend",
  },
  {
    id: "database",
    title: "Database",
    description: "Storage model, schemas, and persistence rules.",
    noteCategory: "Database",
  },
];

export const mapCategoryViewIds: Partial<Record<NoteCategory, WarMapViewId>> = {
  "Original Idea": "original-idea",
  Frontend: "frontend",
  Backend: "backend",
  Database: "database",
};

export type LayoutPanel = {
  size: number;
  minSize: number;
  maxSize: number;
};

export type WorkspaceLayout = {
  panels: Record<PanelId, LayoutPanel>;
  hiddenPanelIds: PanelId[];
  fullscreenPanelId?: PanelId;
  expandedPanelId?: PanelId;
  nodeDetailMode: NodeDetailMode;
};

export const defaultWorkspaceLayout: WorkspaceLayout = {
  panels: {
    notebook: { size: 300, minSize: 220, maxSize: 560 },
    warmap: { size: 1, minSize: 420, maxSize: 9999 },
    planning: { size: 326, minSize: 240, maxSize: 560 },
    activity: { size: 178, minSize: 96, maxSize: 360 },
    nodeDetail: { size: 360, minSize: 280, maxSize: 620 },
  },
  hiddenPanelIds: [],
  fullscreenPanelId: undefined,
  expandedPanelId: undefined,
  nodeDetailMode: "float",
};

export type Project = {
  id: string;
  name: string;
  description: string;
  stage: string;
  progress: number;
  createdAt: string;
  updatedAt: string;
};

export type ProjectRecord = Project & {
  lastOpenedAt: string;
};

export type ProjectIndex = {
  version: 1;
  projects: ProjectRecord[];
  recentProjectId?: string;
};

export type Note = {
  id: string;
  title: string;
  body: string;
  category: NoteCategory;
  tags: string[];
  type: CaptureType;
  important: boolean;
  linkedNodeIds: string[];
  linkedTaskIds: string[];
  createdAt: string;
  updatedAt: string;
};

export type WarMapNode = {
  id: string;
  viewId: WarMapViewId;
  title: string;
  description: string;
  category: string;
  parentNodeId?: string;
  targetViewId?: WarMapViewId;
  targetCategory?: NoteCategory;
  status: NodeStatus;
  shape: NodeShape;
  size: NodeSize;
  color: string;
  icon: string;
  position: { x: number; y: number };
  linkedNoteIds: string[];
  linkedTaskIds: string[];
  linkedDecisionIds: string[];
  comments: string;
  createdAt: string;
  updatedAt: string;
};

export type WarMapEdge = {
  id: string;
  viewId: WarMapViewId;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
  waypoints?: Array<{ x: number; y: number }>;
  label?: string;
  type?: string;
};

export type Task = {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  category: string;
  assignedRoleId: string;
  linkedNodeId?: string;
  linkedNoteIds: string[];
  dueDate?: string;
  agentReady: boolean;
  agentObjective: string;
  agentContext: string;
  acceptanceCriteria: string[];
  filesHint: string[];
  riskLevel: RiskLevel;
  blockedReason?: string;
  estimate?: TaskEstimate;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type Decision = {
  id: string;
  title: string;
  summary: string;
  reason: string;
  alternatives: string;
  status: DecisionStatus;
  linkedNodeId?: string;
  linkedNoteIds: string[];
  linkedTaskIds: string[];
  createdAt: string;
  updatedAt: string;
};

export type ApiCostEstimate = {
  low: number;
  expected: number;
  high: number;
};

export type ApiRequirement = {
  id: string;
  name: string;
  purpose: string;
  category: string;
  keyName: string;
  authType: ApiAuthType;
  status: ApiRequirementStatus;
  priority: Priority;
  sourceType: ApiSourceType;
  confidence: number;
  linkedNodeIds: string[];
  notes: string;
  billingModel: string;
  estimatedMonthlyCost: ApiCostEstimate;
  citationUrl?: string;
  researchedAt?: string;
  createdAt: string;
  updatedAt: string;
};

export type ApiResearchItem = {
  id: string;
  title: string;
  summary: string;
  source: string;
  basedOn: string;
  citationUrl?: string;
  confidence: number;
  relatedApiIds: string[];
  createdAt: string;
  updatedAt: string;
};

export type ApiRequirementSuggestion = {
  id: string;
  name: string;
  purpose: string;
  category: string;
  keyName: string;
  authType: ApiAuthType;
  priority: Priority;
  confidence: number;
  linkedNodeIds: string[];
  rationale: string;
  billingModel: string;
  estimatedMonthlyCost: ApiCostEstimate;
};

export type ActivityEvent = {
  id: string;
  type: Exclude<ActivityFilter, "All">;
  title: string;
  description: string;
  timestamp: string;
  relatedObjectId?: string;
};

export type PlanningRole = {
  id: string;
  name: string;
  description: string;
  status: "Idle" | "Queued" | "Active" | "Blocked";
  progress: number;
  wipLimit: number;
  focus: string;
};

export type WarRoomDocument = {
  version: 1;
  project: Project;
  warMapViews: WarMapView[];
  notes: Note[];
  nodes: WarMapNode[];
  edges: WarMapEdge[];
  tasks: Task[];
  decisions: Decision[];
  apiRequirements: ApiRequirement[];
  apiResearchItems: ApiResearchItem[];
  activities: ActivityEvent[];
  roles: PlanningRole[];
  layout: WorkspaceLayout;
};
