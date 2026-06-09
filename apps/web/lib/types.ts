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

export const visibleNoteCategories = noteCategories.filter(
  (category) => category !== "Design Notes",
) as Exclude<(typeof noteCategories)[number], "Design Notes">[];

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
export const apiEnvironmentNames = ["Local", "Staging", "Production"] as const;
export const apiEnvironmentConfigStatuses = [
  "Not needed",
  "Needed",
  "Configured",
  "Blocked",
] as const;
export const apiSecretStatuses = ["Unknown", "Present", "Missing"] as const;
export const apiHealthStatuses = [
  "Unknown",
  "Healthy",
  "Degraded",
  "Failing",
  "Rate-limited",
] as const;
export const apiWebhookStatuses = [
  "Not used",
  "Unknown",
  "Healthy",
  "Failing",
] as const;
export const apiReviewCadences = [
  "None",
  "Weekly",
  "Monthly",
  "Quarterly",
] as const;
export const apiSignalKinds = [
  "Possible",
  "Required dependency",
  "Provider choice",
] as const;
export const backendSourceTypes = ["Manual", "Inferred", "Live"] as const;
export const backendStatuses = [
  "Missing",
  "Planned",
  "Partial",
  "Implemented",
  "Verified",
  "Blocked",
] as const;
export const frontendStatuses = backendStatuses;
export const frontendSourceTypes = [
  "Manual",
  "Inferred",
  "Linked note",
  "Linked decision",
  "AI-generated",
  "Live",
] as const;
export const interfaceFacets = [
  "Screen",
  "Flow",
  "Component",
  "Interaction",
  "Visual system",
  "Token",
  "Accessibility",
  "Content",
  "State",
  "Implementation",
  "Question",
] as const;
export const frontendStateKinds = [
  "Loading",
  "Empty",
  "Error",
  "Success",
  "Blocked",
  "Permission-limited",
  "Destructive",
  "Edge case",
] as const;
export const frontendVisualSystemKinds = [
  "Token",
  "Typography",
  "Spacing",
  "Color semantics",
  "Radius",
  "Elevation",
  "Motion",
] as const;
export const frontendPerformanceKinds = [
  "LCP",
  "INP",
  "CLS",
  "Bundle",
  "Instrumentation",
] as const;
export const backendEnvironments = [
  "Local",
  "Staging",
  "Production",
  "All",
] as const;
export const backendSeverities = [
  "Critical",
  "High",
  "Medium",
  "Low",
] as const;
export const backendRequirementGroups = [
  "Runtime",
  "Infrastructure",
  "Deployment",
] as const;
export const backendCostProviders = ["Render", "Railway", "Fly.io"] as const;
export const backendCostAreas = [
  "App compute",
  "Database",
  "Storage",
  "Bandwidth / egress",
  "Logs / observability",
  "Background jobs",
  "Support / governance",
] as const;
export const backendStorageKinds = [
  "Database",
  "Object storage",
  "Logs",
  "Backups",
] as const;
export const backendUsageSnapshotKinds = ["Estimate", "Live"] as const;
export const backendReliabilityKinds = [
  "SLO / uptime",
  "Health checks",
  "Release",
  "Rollback",
  "Incident / alert",
  "Queue / worker",
  "Backup",
  "Dependency",
  "Capacity",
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
export const auditEventKinds = [
  "Note",
  "Task",
  "Decision",
  "WarMap",
  "Layout",
  "Import/Export",
] as const;
export const auditSources = ["Manual", "System", "Sync", "AI"] as const;
export const auditImpactLevels = ["Low", "Medium", "High"] as const;
export const auditEntityKinds = [
  "note",
  "task",
  "decision",
  "node",
  "edge",
  "layout",
  "project",
] as const;
export const historyMilestoneKinds = [
  "checkpoint",
  "release",
  "planning-review",
  "freeze",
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
export const warmapDepthPatterns = ["dots", "lines", "grid"] as const;

export type NoteCategory = (typeof noteCategories)[number];
export type CaptureType = (typeof captureTypes)[number];
export type TaskStatus = (typeof taskStatuses)[number];
export type Priority = (typeof priorities)[number];
export type ApiRequirementStatus = (typeof apiRequirementStatuses)[number];
export type ApiAuthType = (typeof apiAuthTypes)[number];
export type ApiSourceType = (typeof apiSourceTypes)[number];
export type ApiEnvironmentName = (typeof apiEnvironmentNames)[number];
export type ApiEnvironmentConfigStatus =
  (typeof apiEnvironmentConfigStatuses)[number];
export type ApiSecretStatus = (typeof apiSecretStatuses)[number];
export type ApiHealthStatus = (typeof apiHealthStatuses)[number];
export type ApiWebhookStatus = (typeof apiWebhookStatuses)[number];
export type ApiReviewCadence = (typeof apiReviewCadences)[number];
export type ApiSignalKind = (typeof apiSignalKinds)[number];
export type BackendSourceType = (typeof backendSourceTypes)[number];
export type BackendStatus = (typeof backendStatuses)[number];
export type FrontendStatus = (typeof frontendStatuses)[number];
export type FrontendSourceType = (typeof frontendSourceTypes)[number];
export type InterfaceFacet = (typeof interfaceFacets)[number];
export type FrontendStateKind = (typeof frontendStateKinds)[number];
export type FrontendVisualSystemKind =
  (typeof frontendVisualSystemKinds)[number];
export type FrontendPerformanceKind =
  (typeof frontendPerformanceKinds)[number];
export type BackendEnvironment = (typeof backendEnvironments)[number];
export type BackendSeverity = (typeof backendSeverities)[number];
export type BackendRequirementGroup =
  (typeof backendRequirementGroups)[number];
export type BackendCostProvider = (typeof backendCostProviders)[number];
export type BackendCostArea = (typeof backendCostAreas)[number];
export type BackendStorageKind = (typeof backendStorageKinds)[number];
export type BackendUsageSnapshotKind =
  (typeof backendUsageSnapshotKinds)[number];
export type BackendReliabilityKind =
  (typeof backendReliabilityKinds)[number];
export type RiskLevel = (typeof riskLevels)[number];
export type TaskEstimate = (typeof taskEstimates)[number];
export type NodeStatus = (typeof nodeStatuses)[number];
export type NodeShape = (typeof nodeShapes)[number];
export type DecisionStatus = (typeof decisionStatuses)[number];
export type ActivityFilter = (typeof activityFilters)[number];
export type AuditEventKind = (typeof auditEventKinds)[number];
export type AuditSource = (typeof auditSources)[number];
export type AuditImpactLevel = (typeof auditImpactLevels)[number];
export type AuditEntityKind = (typeof auditEntityKinds)[number];
export type HistoryMilestoneKind = (typeof historyMilestoneKinds)[number];
export type PanelId = (typeof panelIds)[number];
export type WorkspacePanelId = (typeof workspacePanelIds)[number];
export type NodeDetailMode = (typeof nodeDetailModes)[number];
export type WarMapViewId = (typeof warMapViewIds)[number];
export type NotebookSurfaceId = (typeof notebookSurfaceIds)[number];
export type UITheme = "dark" | "light" | "professional" | "bloomberg";
export type WarmapDepthPattern = (typeof warmapDepthPatterns)[number];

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

export type WarMapViewport = {
  x: number;
  y: number;
  zoom: number;
};

export type WorkspaceSessionState = {
  route: string;
  selectedCategory: NoteCategory;
  activeWarMapViewId: WarMapViewId;
  activeNotebookSurface: NotebookSurfaceId;
  selectedNoteId?: string;
  selectedNodeId?: string;
  noteSearch: string;
  noteTypeFilter: CaptureType | "All";
  activityFilter: ActivityFilter;
  uiTheme: UITheme;
  warmapDepthPattern: WarmapDepthPattern;
  warmapSnapEnabled: boolean;
  warmapViewports: Partial<Record<WarMapViewId, WarMapViewport>>;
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

export const defaultWorkspaceSession: WorkspaceSessionState = {
  route: "/",
  selectedCategory: "Original Idea",
  activeWarMapViewId: "overview",
  activeNotebookSurface: "WarMap",
  selectedNoteId: undefined,
  selectedNodeId: undefined,
  noteSearch: "",
  noteTypeFilter: "All",
  activityFilter: "All",
  uiTheme: "dark",
  warmapDepthPattern: "dots",
  warmapSnapEnabled: true,
  warmapViewports: {},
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
  interfaceFacet?: InterfaceFacet;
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

export type ApiEnvironmentRecord = {
  environment: ApiEnvironmentName;
  enabled: boolean;
  configStatus: ApiEnvironmentConfigStatus;
  secretName: string;
  secretStatus: ApiSecretStatus;
  healthStatus: ApiHealthStatus;
  quotaStatus: string;
  expectedMonthlyCost: number;
  notes: string;
  lastVerifiedAt?: string;
};

export type ApiProviderComparison = {
  id: string;
  providerName: string;
  pricingUrl?: string;
  billingModel: string;
  freeTier: string;
  usageAssumptions: string;
  supportPlan: string;
  egressNotes: string;
  low: number;
  expected: number;
  high: number;
  recommended: boolean;
  recommendationReason: string;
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
  environments: ApiEnvironmentRecord[];
  providerComparisons: ApiProviderComparison[];
  ownerRoleId: string;
  linkedTaskIds: string[];
  linkedDecisionIds: string[];
  reviewCadence: ApiReviewCadence;
  nextReviewAt?: string;
  approvedDecisionId?: string;
  operationalStatus: ApiHealthStatus;
  lastHealthyAt?: string;
  lastIncidentAt?: string;
  quotaNotes: string;
  webhookStatus: ApiWebhookStatus;
  contractRenewalDate?: string;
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
  providerName: string;
  pros: string;
  cons: string;
  risks: string;
  slaNotes: string;
  complianceFit: string;
  contractConstraints: string;
  finalRecommendation: string;
  recommendationRationale: string;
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
  signalKind: ApiSignalKind;
  billingModel: string;
  estimatedMonthlyCost: ApiCostEstimate;
};

export type BackendRecordBase = {
  id: string;
  status: BackendStatus;
  sourceType: BackendSourceType;
  lastUpdatedAt: string;
  linkedNodeIds: string[];
  evidenceUrl?: string;
  environment?: BackendEnvironment;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type BackendHostingRequirement = BackendRecordBase & {
  title: string;
  group: BackendRequirementGroup;
  requiredForProduction: boolean;
  owner: string;
};

export type BackendProviderEstimate = BackendRecordBase & {
  provider: BackendCostProvider;
  costArea: BackendCostArea;
  low: number;
  expected: number;
  high: number;
  assumptions: string;
  recommended: boolean;
  recommendationReason: string;
};

export type BackendSecurityCheck = BackendRecordBase & {
  title: string;
  control: string;
  severity: BackendSeverity;
  loggingCoverage: boolean;
};

export type BackendStorageProfile = BackendRecordBase & {
  label: string;
  kind: BackendStorageKind;
  sizeGb?: number;
  dailyGrowthGb?: number;
};

export type BackendUsageSnapshot = BackendRecordBase & {
  kind: BackendUsageSnapshotKind;
  requestsPerMinute?: number;
  activeUsers?: number;
  jobRuns?: number;
  queueDepth?: number;
  apiErrorRate?: number;
  latencyP95Ms?: number;
  saturationPercent?: number;
};

export type BackendReliabilitySignal = BackendRecordBase & {
  title: string;
  kind: BackendReliabilityKind;
  value: string;
};

export type BackendSuggestionKind =
  | "hosting"
  | "security"
  | "reliability";

export type BackendSuggestion = {
  id: string;
  kind: BackendSuggestionKind;
  title: string;
  detail: string;
  status: BackendStatus;
  sourceType: BackendSourceType;
  linkedNodeIds: string[];
};

export type FrontendRecordBase = {
  id: string;
  status: FrontendStatus;
  sourceType: FrontendSourceType;
  lastUpdatedAt: string;
  linkedNodeIds: string[];
  linkedNoteIds: string[];
  linkedTaskIds: string[];
  linkedDecisionIds: string[];
  evidenceUrl?: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type FrontendScreen = FrontendRecordBase & {
  name: string;
  route: string;
  purpose: string;
  flowIds: string[];
  componentIds: string[];
  stateIds: string[];
};

export type FrontendFlow = FrontendRecordBase & {
  name: string;
  entryScreenId?: string;
  exitScreenId?: string;
  trigger: string;
};

export type FrontendComponent = FrontendRecordBase & {
  name: string;
  role: string;
  maturity: FrontendStatus;
  tokenRefs: string;
  behaviorConstraints: string;
  accessibilityNeeds: string;
  screenIds: string[];
};

export type FrontendStateDefinition = FrontendRecordBase & {
  name: string;
  kind: FrontendStateKind;
  screenId?: string;
  componentId?: string;
  expectedBehavior: string;
};

export type FrontendVisualSystemItem = FrontendRecordBase & {
  name: string;
  kind: FrontendVisualSystemKind;
  value: string;
  usage: string;
};

export type FrontendAccessibilityCheck = FrontendRecordBase & {
  title: string;
  pattern: string;
  severity: BackendSeverity;
};

export type FrontendPerformanceSignal = FrontendRecordBase & {
  title: string;
  kind: FrontendPerformanceKind;
  budget: string;
  currentValue: string;
  measurementState: "Assumed" | "Local" | "Telemetry";
};

export type FrontendSuggestionKind =
  | "screen"
  | "state"
  | "accessibility"
  | "visual"
  | "performance";

export type FrontendSuggestion = {
  id: string;
  kind: FrontendSuggestionKind;
  title: string;
  detail: string;
  status: FrontendStatus;
  sourceType: FrontendSourceType;
  linkedNodeIds: string[];
};

export type ActivityEvent = {
  id: string;
  type: Exclude<ActivityFilter, "All">;
  title: string;
  description: string;
  timestamp: string;
  relatedObjectId?: string;
  eventKind?: AuditEventKind;
  source?: AuditSource;
  sessionId?: string;
  impact?: AuditImpactLevel;
  summary?: string;
  category?: string;
  entities?: AuditEntityRef[];
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  checkpointId?: string;
  restoreOfEventId?: string;
  coalesceKey?: string;
  startedAt?: string;
  changeCount?: number;
};

export type AuditEntityRef = {
  kind: AuditEntityKind;
  id: string;
  label: string;
};

export type CoreHistorySnapshot = {
  project: Project;
  notes: Note[];
  nodes: WarMapNode[];
  edges: WarMapEdge[];
  tasks: Task[];
  decisions: Decision[];
  layout: WorkspaceLayout;
};

export type HistoryCheckpoint = {
  id: string;
  label: string;
  milestone: HistoryMilestoneKind;
  createdAt: string;
  eventId: string;
  snapshot: CoreHistorySnapshot;
};

export type RecycleBinEntry = {
  id: string;
  entityKind: Extract<AuditEntityKind, "note" | "task" | "decision" | "node" | "edge">;
  entityId: string;
  label: string;
  deletedAt: string;
  payload: Record<string, unknown>;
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
  frontendScreens: FrontendScreen[];
  frontendFlows: FrontendFlow[];
  frontendComponents: FrontendComponent[];
  frontendStates: FrontendStateDefinition[];
  frontendVisualSystemItems: FrontendVisualSystemItem[];
  frontendAccessibilityChecks: FrontendAccessibilityCheck[];
  frontendPerformanceSignals: FrontendPerformanceSignal[];
  backendHostingRequirements: BackendHostingRequirement[];
  backendProviderEstimates: BackendProviderEstimate[];
  backendSecurityChecks: BackendSecurityCheck[];
  backendStorageProfiles: BackendStorageProfile[];
  backendUsageSnapshots: BackendUsageSnapshot[];
  backendReliabilitySignals: BackendReliabilitySignal[];
  activities: ActivityEvent[];
  historyCheckpoints: HistoryCheckpoint[];
  recycleBin: RecycleBinEntry[];
  roles: PlanningRole[];
  layout: WorkspaceLayout;
  workspaceSession: WorkspaceSessionState;
};

export type ProjectCurrentState = Omit<
  WarRoomDocument,
  | "version"
  | "project"
  | "activities"
  | "historyCheckpoints"
  | "recycleBin"
  | "layout"
  | "workspaceSession"
>;

export type ProjectWorkspaceState = WorkspaceSessionState & {
  layout: WorkspaceLayout;
};

export type ProjectExportType = "full-project" | "ai-snapshot";

export type ProjectExportEnvelopeV2 = {
  format: "ai-control-board-project";
  schemaVersion: "2.0.0";
  appVersion: string;
  exportedAt: string;
  exportType: ProjectExportType;
  project: Project;
  currentState: ProjectCurrentState;
  workspaceState: ProjectWorkspaceState;
  history: {
    events: ActivityEvent[];
    checkpoints: HistoryCheckpoint[];
  };
  trash: {
    entries: RecycleBinEntry[];
  };
  aiContext: {
    authority: string;
    collectionGuide: Record<string, string>;
    collectionCounts: Record<string, number>;
    relationshipIndex?: Array<{
      fromType: string;
      fromId: string;
      toType: string;
      toId: string;
      relationship: string;
    }>;
  };
};

export type ProjectPackageManifest = {
  format: "ai-control-board-package";
  packageVersion: 1;
  schemaVersion: "2.0.0";
  appVersion: string;
  exportedAt: string;
  projectId: string;
  files: Array<{
    path: "project.json" | "project.schema.json";
    mediaType: string;
    sha256: string;
    size: number;
  }>;
};

export type ProjectImportResolution = "copy" | "replace";

export type ProjectImportPreview = {
  token: string;
  filename: string;
  project: Project;
  sourceFormat: "v2-json" | "v2-zip" | "legacy-v1-json";
  sourceAppVersion: string;
  schemaVersion: string;
  exportedAt?: string;
  exportType: ProjectExportType | "legacy-full-project";
  collectionCounts: Record<string, number>;
  historyCount: number;
  checkpointCount: number;
  trashCount: number;
  warnings: string[];
  errors: string[];
  conflict: boolean;
};
