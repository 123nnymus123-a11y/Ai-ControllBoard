import { z } from "zod";
import {
  activityFilters,
  auditEntityKinds,
  auditEventKinds,
  auditImpactLevels,
  auditSources,
  apiAuthTypes,
  apiEnvironmentConfigStatuses,
  apiEnvironmentNames,
  apiHealthStatuses,
  apiRequirementStatuses,
  apiReviewCadences,
  apiSecretStatuses,
  apiSourceTypes,
  apiWebhookStatuses,
  backendCostAreas,
  backendCostProviders,
  backendEnvironments,
  backendReliabilityKinds,
  backendRequirementGroups,
  backendSeverities,
  backendSourceTypes,
  backendStatuses,
  backendStorageKinds,
  backendUsageSnapshotKinds,
  captureTypes,
  defaultWorkspaceSession,
  defaultWorkspaceLayout,
  defaultWarMapViews,
  decisionStatuses,
  frontendPerformanceKinds,
  frontendSourceTypes,
  frontendStateKinds,
  frontendStatuses,
  frontendVisualSystemKinds,
  historyMilestoneKinds,
  interfaceFacets,
  nodeDetailModes,
  nodeStatuses,
  nodeShapes,
  notebookSurfaceIds,
  noteCategories,
  panelIds,
  priorities,
  riskLevels,
  taskEstimates,
  taskStatuses,
  warmapDepthPatterns,
  warMapViewIds,
} from "./types";
import { NODE_SIZE_DEFAULT, NODE_SIZE_MAX, NODE_SIZE_MIN } from "./node-size";

const timestamp = z.string().datetime();

export const projectSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  stage: z.string(),
  progress: z.number().min(0).max(100),
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const projectRecordSchema = projectSchema.extend({
  lastOpenedAt: timestamp,
});

export const projectIndexSchema = z.object({
  version: z.literal(1),
  projects: z.array(projectRecordSchema),
  recentProjectId: z.string().optional(),
});

export const noteSchema = z.object({
  id: z.string(),
  title: z.string(),
  body: z.string(),
  category: z.enum(noteCategories),
  interfaceFacet: z.enum(interfaceFacets).optional(),
  tags: z.array(z.string()),
  type: z.enum(captureTypes),
  important: z.boolean(),
  linkedNodeIds: z.array(z.string()),
  linkedTaskIds: z.array(z.string()),
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const warMapViewSchema = z.object({
  id: z.enum(warMapViewIds),
  title: z.string(),
  description: z.string(),
  noteCategory: z.enum(noteCategories).optional(),
});

export const nodeSchema = z.object({
  id: z.string(),
  viewId: z.enum(warMapViewIds).default("overview"),
  title: z.string(),
  description: z.string(),
  category: z.string(),
  parentNodeId: z.string().optional(),
  targetViewId: z.enum(warMapViewIds).optional(),
  targetCategory: z.enum(noteCategories).optional(),
  status: z.enum(nodeStatuses),
  shape: z.enum(nodeShapes).default("rounded"),
  size: z
    .preprocess(
      (value) => {
        if (typeof value === "number") {
          return { width: value, height: NODE_SIZE_DEFAULT.height };
        }
        return value;
      },
      z.object({
        width: z.number().min(NODE_SIZE_MIN).max(NODE_SIZE_MAX),
        height: z.number().min(NODE_SIZE_MIN).max(NODE_SIZE_MAX),
      }),
    )
    .default(NODE_SIZE_DEFAULT),
  color: z.string(),
  icon: z.string(),
  position: z.object({ x: z.number(), y: z.number() }),
  linkedNoteIds: z.array(z.string()),
  linkedTaskIds: z.array(z.string()),
  linkedDecisionIds: z.array(z.string()),
  comments: z.string(),
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const edgeSchema = z.object({
  id: z.string(),
  viewId: z.enum(warMapViewIds).default("overview"),
  source: z.string(),
  target: z.string(),
  sourceHandle: z.string().optional(),
  targetHandle: z.string().optional(),
  waypoints: z.array(z.object({ x: z.number(), y: z.number() })).optional(),
  label: z.string().optional(),
  type: z.string().optional(),
});

export const taskSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  status: z.enum(taskStatuses),
  priority: z.enum(priorities),
  category: z.string(),
  assignedRoleId: z.string(),
  linkedNodeId: z.string().optional(),
  linkedNoteIds: z.array(z.string()),
  dueDate: z.string().optional(),
  agentReady: z.boolean().default(false),
  agentObjective: z.string().default(""),
  agentContext: z.string().default(""),
  acceptanceCriteria: z.array(z.string()).default([]),
  filesHint: z.array(z.string()).default([]),
  riskLevel: z.enum(riskLevels).default("Medium"),
  blockedReason: z.string().optional(),
  estimate: z.enum(taskEstimates).optional(),
  sortOrder: z.number().default(0),
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const decisionSchema = z.object({
  id: z.string(),
  title: z.string(),
  summary: z.string(),
  reason: z.string(),
  alternatives: z.string(),
  status: z.enum(decisionStatuses),
  linkedNodeId: z.string().optional(),
  linkedNoteIds: z.array(z.string()),
  linkedTaskIds: z.array(z.string()),
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const apiCostEstimateSchema = z.object({
  low: z.number().min(0).default(0),
  expected: z.number().min(0).default(0),
  high: z.number().min(0).default(0),
});

export const apiEnvironmentRecordSchema = z.object({
  environment: z.enum(apiEnvironmentNames),
  enabled: z.boolean().default(false),
  configStatus: z.enum(apiEnvironmentConfigStatuses).default("Needed"),
  secretName: z.string().default(""),
  secretStatus: z.enum(apiSecretStatuses).default("Unknown"),
  healthStatus: z.enum(apiHealthStatuses).default("Unknown"),
  quotaStatus: z.string().default("Unknown"),
  expectedMonthlyCost: z.number().min(0).default(0),
  notes: z.string().default(""),
  lastVerifiedAt: timestamp.optional(),
});

export const apiProviderComparisonSchema = z.object({
  id: z.string(),
  providerName: z.string(),
  pricingUrl: z.string().optional(),
  billingModel: z.string().default("Usage based"),
  freeTier: z.string().default(""),
  usageAssumptions: z.string().default(""),
  supportPlan: z.string().default(""),
  egressNotes: z.string().default(""),
  low: z.number().min(0).default(0),
  expected: z.number().min(0).default(0),
  high: z.number().min(0).default(0),
  recommended: z.boolean().default(false),
  recommendationReason: z.string().default(""),
});

export const apiRequirementSchema = z.object({
  id: z.string(),
  name: z.string(),
  purpose: z.string().default(""),
  category: z.string().default("General"),
  keyName: z.string().default(""),
  authType: z.enum(apiAuthTypes).default("API key"),
  status: z.enum(apiRequirementStatuses).default("Needed"),
  priority: z.enum(priorities).default("Medium"),
  sourceType: z.enum(apiSourceTypes).default("Manual"),
  confidence: z.number().min(0).max(100).default(60),
  linkedNodeIds: z.array(z.string()).default([]),
  notes: z.string().default(""),
  billingModel: z.string().default("Usage based"),
  estimatedMonthlyCost: apiCostEstimateSchema.default({
    low: 0,
    expected: 0,
    high: 0,
  }),
  citationUrl: z.string().optional(),
  researchedAt: timestamp.optional(),
  environments: z.array(apiEnvironmentRecordSchema).default([
    {
      environment: "Local",
      enabled: true,
      configStatus: "Needed",
      secretName: "",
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
      secretName: "",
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
      secretName: "",
      secretStatus: "Unknown",
      healthStatus: "Unknown",
      quotaStatus: "Unknown",
      expectedMonthlyCost: 0,
      notes: "",
    },
  ]),
  providerComparisons: z.array(apiProviderComparisonSchema).default([]),
  ownerRoleId: z.string().default(""),
  linkedTaskIds: z.array(z.string()).default([]),
  linkedDecisionIds: z.array(z.string()).default([]),
  reviewCadence: z.enum(apiReviewCadences).default("Monthly"),
  nextReviewAt: z.string().optional(),
  approvedDecisionId: z.string().optional(),
  operationalStatus: z.enum(apiHealthStatuses).default("Unknown"),
  lastHealthyAt: timestamp.optional(),
  lastIncidentAt: timestamp.optional(),
  quotaNotes: z.string().default(""),
  webhookStatus: z.enum(apiWebhookStatuses).default("Unknown"),
  contractRenewalDate: z.string().optional(),
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const apiResearchItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  summary: z.string().default(""),
  source: z.string().default("Manual research"),
  basedOn: z.string().default("Idea tab and WarMap signals"),
  citationUrl: z.string().optional(),
  confidence: z.number().min(0).max(100).default(50),
  relatedApiIds: z.array(z.string()).default([]),
  providerName: z.string().default(""),
  pros: z.string().default(""),
  cons: z.string().default(""),
  risks: z.string().default(""),
  slaNotes: z.string().default(""),
  complianceFit: z.string().default(""),
  contractConstraints: z.string().default(""),
  finalRecommendation: z.string().default(""),
  recommendationRationale: z.string().default(""),
  createdAt: timestamp,
  updatedAt: timestamp,
});

const frontendBaseRecordSchema = z.object({
  id: z.string(),
  status: z.enum(frontendStatuses).default("Planned"),
  sourceType: z.enum(frontendSourceTypes).default("Manual"),
  lastUpdatedAt: timestamp,
  linkedNodeIds: z.array(z.string()).default([]),
  linkedNoteIds: z.array(z.string()).default([]),
  linkedTaskIds: z.array(z.string()).default([]),
  linkedDecisionIds: z.array(z.string()).default([]),
  evidenceUrl: z.string().optional(),
  notes: z.string().default(""),
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const frontendScreenSchema = frontendBaseRecordSchema.extend({
  name: z.string(),
  route: z.string().default(""),
  purpose: z.string().default(""),
  flowIds: z.array(z.string()).default([]),
  componentIds: z.array(z.string()).default([]),
  stateIds: z.array(z.string()).default([]),
});

export const frontendFlowSchema = frontendBaseRecordSchema.extend({
  name: z.string(),
  entryScreenId: z.string().optional(),
  exitScreenId: z.string().optional(),
  trigger: z.string().default(""),
});

export const frontendComponentSchema = frontendBaseRecordSchema.extend({
  name: z.string(),
  role: z.string().default(""),
  maturity: z.enum(frontendStatuses).default("Planned"),
  tokenRefs: z.string().default(""),
  behaviorConstraints: z.string().default(""),
  accessibilityNeeds: z.string().default(""),
  screenIds: z.array(z.string()).default([]),
});

export const frontendStateSchema = frontendBaseRecordSchema.extend({
  name: z.string(),
  kind: z.enum(frontendStateKinds).default("Loading"),
  screenId: z.string().optional(),
  componentId: z.string().optional(),
  expectedBehavior: z.string().default(""),
});

export const frontendVisualSystemItemSchema = frontendBaseRecordSchema.extend({
  name: z.string(),
  kind: z.enum(frontendVisualSystemKinds).default("Token"),
  value: z.string().default(""),
  usage: z.string().default(""),
});

export const frontendAccessibilityCheckSchema = frontendBaseRecordSchema.extend({
  title: z.string(),
  pattern: z.string().default("General"),
  severity: z.enum(backendSeverities).default("Medium"),
});

export const frontendPerformanceSignalSchema = frontendBaseRecordSchema.extend({
  title: z.string(),
  kind: z.enum(frontendPerformanceKinds).default("Instrumentation"),
  budget: z.string().default(""),
  currentValue: z.string().default(""),
  measurementState: z.enum(["Assumed", "Local", "Telemetry"]).default("Assumed"),
});

const backendBaseRecordSchema = z.object({
  id: z.string(),
  status: z.enum(backendStatuses).default("Planned"),
  sourceType: z.enum(backendSourceTypes).default("Manual"),
  lastUpdatedAt: timestamp,
  linkedNodeIds: z.array(z.string()).default([]),
  evidenceUrl: z.string().optional(),
  environment: z.enum(backendEnvironments).optional(),
  notes: z.string().default(""),
  createdAt: timestamp,
  updatedAt: timestamp,
});

export const backendHostingRequirementSchema = backendBaseRecordSchema.extend({
  title: z.string(),
  group: z.enum(backendRequirementGroups).default("Runtime"),
  requiredForProduction: z.boolean().default(true),
  owner: z.string().default(""),
});

export const backendProviderEstimateSchema = backendBaseRecordSchema.extend({
  provider: z.enum(backendCostProviders),
  costArea: z.enum(backendCostAreas),
  low: z.number().min(0).default(0),
  expected: z.number().min(0).default(0),
  high: z.number().min(0).default(0),
  assumptions: z.string().default(""),
  recommended: z.boolean().default(false),
  recommendationReason: z.string().default(""),
});

export const backendSecurityCheckSchema = backendBaseRecordSchema.extend({
  title: z.string(),
  control: z.string().default("General"),
  severity: z.enum(backendSeverities).default("Medium"),
  loggingCoverage: z.boolean().default(false),
});

export const backendStorageProfileSchema = backendBaseRecordSchema.extend({
  label: z.string(),
  kind: z.enum(backendStorageKinds).default("Database"),
  sizeGb: z.number().min(0).optional(),
  dailyGrowthGb: z.number().min(0).optional(),
});

export const backendUsageSnapshotSchema = backendBaseRecordSchema.extend({
  kind: z.enum(backendUsageSnapshotKinds).default("Estimate"),
  requestsPerMinute: z.number().min(0).optional(),
  activeUsers: z.number().min(0).optional(),
  jobRuns: z.number().min(0).optional(),
  queueDepth: z.number().min(0).optional(),
  apiErrorRate: z.number().min(0).optional(),
  latencyP95Ms: z.number().min(0).optional(),
  saturationPercent: z.number().min(0).max(100).optional(),
});

export const backendReliabilitySignalSchema = backendBaseRecordSchema.extend({
  title: z.string(),
  kind: z.enum(backendReliabilityKinds).default("Health checks"),
  value: z.string().default(""),
});

export const activitySchema = z.object({
  id: z.string(),
  type: z.enum(
    activityFilters.filter((item) => item !== "All") as [
      Exclude<(typeof activityFilters)[number], "All">,
      ...Exclude<(typeof activityFilters)[number], "All">[],
    ],
  ),
  title: z.string(),
  description: z.string(),
  timestamp: timestamp,
  relatedObjectId: z.string().optional(),
  eventKind: z.enum(auditEventKinds).optional(),
  source: z.enum(auditSources).optional(),
  sessionId: z.string().optional(),
  impact: z.enum(auditImpactLevels).optional(),
  summary: z.string().optional(),
  category: z.string().optional(),
  entities: z
    .array(
      z.object({
        kind: z.enum(auditEntityKinds),
        id: z.string(),
        label: z.string(),
      }),
    )
    .optional(),
  before: z.record(z.unknown()).optional(),
  after: z.record(z.unknown()).optional(),
  checkpointId: z.string().optional(),
  restoreOfEventId: z.string().optional(),
  coalesceKey: z.string().optional(),
  startedAt: timestamp.optional(),
  changeCount: z.number().int().positive().optional(),
});

export const roleSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  status: z.enum(["Idle", "Queued", "Active", "Blocked"]),
  progress: z.number().min(0).max(100),
  wipLimit: z.number().min(1).max(20).default(3),
  focus: z.string().default(""),
});

export const layoutPanelSchema = z.object({
  size: z.number(),
  minSize: z.number(),
  maxSize: z.number(),
});

export const layoutSchema = z
  .object({
    panels: z
      .object({
        notebook: layoutPanelSchema.default(
          defaultWorkspaceLayout.panels.notebook,
        ),
        warmap: layoutPanelSchema.default(defaultWorkspaceLayout.panels.warmap),
        planning: layoutPanelSchema.default(
          defaultWorkspaceLayout.panels.planning,
        ),
        activity: layoutPanelSchema.default(
          defaultWorkspaceLayout.panels.activity,
        ),
        nodeDetail: layoutPanelSchema.default(
          defaultWorkspaceLayout.panels.nodeDetail,
        ),
      })
      .default(defaultWorkspaceLayout.panels),
    hiddenPanelIds: z
      .array(z.enum(panelIds))
      .default(defaultWorkspaceLayout.hiddenPanelIds),
    fullscreenPanelId: z.enum(panelIds).optional(),
    expandedPanelId: z.enum(panelIds).optional(),
    nodeDetailMode: z
      .enum(nodeDetailModes)
      .default(defaultWorkspaceLayout.nodeDetailMode),
  })
  .default(defaultWorkspaceLayout);

export const workspaceSessionSchema = z
  .object({
    route: z.string().default(defaultWorkspaceSession.route),
    selectedCategory: z
      .enum(noteCategories)
      .default(defaultWorkspaceSession.selectedCategory),
    activeWarMapViewId: z
      .enum(warMapViewIds)
      .default(defaultWorkspaceSession.activeWarMapViewId),
    activeNotebookSurface: z
      .enum(notebookSurfaceIds)
      .default(defaultWorkspaceSession.activeNotebookSurface),
    selectedNoteId: z.string().optional(),
    selectedNodeId: z.string().optional(),
    noteSearch: z.string().default(defaultWorkspaceSession.noteSearch),
    noteTypeFilter: z
      .union([z.enum(captureTypes), z.literal("All")])
      .default(defaultWorkspaceSession.noteTypeFilter),
    activityFilter: z
      .enum(activityFilters)
      .default(defaultWorkspaceSession.activityFilter),
    uiTheme: z
      .enum(["dark", "light", "professional", "bloomberg"])
      .default(defaultWorkspaceSession.uiTheme),
    warmapDepthPattern: z
      .enum(warmapDepthPatterns)
      .default(defaultWorkspaceSession.warmapDepthPattern),
    warmapSnapEnabled: z
      .boolean()
      .default(defaultWorkspaceSession.warmapSnapEnabled),
    warmapViewports: z
      .record(
        z.enum(warMapViewIds),
        z.object({
          x: z.number().finite(),
          y: z.number().finite(),
          zoom: z.number().finite().positive(),
        }),
      )
      .default(defaultWorkspaceSession.warmapViewports),
  })
  .default(defaultWorkspaceSession);

export const coreHistorySnapshotSchema = z.object({
  project: projectSchema,
  notes: z.array(noteSchema),
  nodes: z.array(nodeSchema),
  edges: z.array(edgeSchema),
  tasks: z.array(taskSchema),
  decisions: z.array(decisionSchema),
  layout: layoutSchema,
});

export const historyCheckpointSchema = z.object({
  id: z.string(),
  label: z.string(),
  milestone: z.enum(historyMilestoneKinds),
  createdAt: timestamp,
  eventId: z.string(),
  snapshot: coreHistorySnapshotSchema,
});

export const recycleBinEntrySchema = z.object({
  id: z.string(),
  entityKind: z.enum(["note", "task", "decision", "node", "edge"]),
  entityId: z.string(),
  label: z.string(),
  deletedAt: timestamp,
  payload: z.record(z.unknown()),
});

export const documentSchema = z.object({
  version: z.literal(1),
  project: projectSchema,
  warMapViews: z.array(warMapViewSchema).default(defaultWarMapViews),
  notes: z.array(noteSchema),
  nodes: z.array(nodeSchema),
  edges: z.array(edgeSchema),
  tasks: z.array(taskSchema),
  decisions: z.array(decisionSchema),
  apiRequirements: z.array(apiRequirementSchema).default([]),
  apiResearchItems: z.array(apiResearchItemSchema).default([]),
  frontendScreens: z.array(frontendScreenSchema).default([]),
  frontendFlows: z.array(frontendFlowSchema).default([]),
  frontendComponents: z.array(frontendComponentSchema).default([]),
  frontendStates: z.array(frontendStateSchema).default([]),
  frontendVisualSystemItems: z.array(frontendVisualSystemItemSchema).default([]),
  frontendAccessibilityChecks: z.array(frontendAccessibilityCheckSchema).default([]),
  frontendPerformanceSignals: z.array(frontendPerformanceSignalSchema).default([]),
  backendHostingRequirements: z.array(backendHostingRequirementSchema).default([]),
  backendProviderEstimates: z.array(backendProviderEstimateSchema).default([]),
  backendSecurityChecks: z.array(backendSecurityCheckSchema).default([]),
  backendStorageProfiles: z.array(backendStorageProfileSchema).default([]),
  backendUsageSnapshots: z.array(backendUsageSnapshotSchema).default([]),
  backendReliabilitySignals: z.array(backendReliabilitySignalSchema).default([]),
  activities: z.array(activitySchema),
  historyCheckpoints: z.array(historyCheckpointSchema).default([]),
  recycleBin: z.array(recycleBinEntrySchema).default([]),
  roles: z.array(roleSchema),
  layout: layoutSchema,
  workspaceSession: workspaceSessionSchema,
});
