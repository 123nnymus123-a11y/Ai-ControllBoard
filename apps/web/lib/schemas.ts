import { z } from "zod";
import {
  activityFilters,
  apiAuthTypes,
  apiRequirementStatuses,
  apiSourceTypes,
  captureTypes,
  defaultWorkspaceLayout,
  defaultWarMapViews,
  decisionStatuses,
  nodeDetailModes,
  nodeStatuses,
  nodeShapes,
  noteCategories,
  panelIds,
  priorities,
  riskLevels,
  taskEstimates,
  taskStatuses,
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
  createdAt: timestamp,
  updatedAt: timestamp,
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
  activities: z.array(activitySchema),
  roles: z.array(roleSchema),
  layout: layoutSchema,
});
