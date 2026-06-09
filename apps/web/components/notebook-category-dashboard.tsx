"use client";

import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock3,
  ClipboardCheck,
  Database,
  DollarSign,
  FileSearch,
  Gauge,
  GitBranch,
  HardDrive,
  HeartPulse,
  KeyRound,
  Lightbulb,
  Link2,
  LockKeyhole,
  Plus,
  RadioTower,
  Search,
  Server,
  ShieldCheck,
  Table2,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import type { FormEvent, ReactNode } from "react";
import { useMemo, useState } from "react";
import { categoryIcons } from "@/components/icons";
import { ControlButton } from "@/components/control-button";
import { VersionHistoryDashboard } from "@/components/version-history-dashboard";
import { useWarRoomStore } from "@/lib/store";
import {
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
  frontendPerformanceKinds,
  frontendSourceTypes,
  frontendStateKinds,
  frontendStatuses,
  frontendVisualSystemKinds,
  priorities,
  type ApiAuthType,
  type ApiEnvironmentName,
  type ApiHealthStatus,
  type ApiProviderComparison,
  type ApiRequirement,
  type ApiRequirementSuggestion,
  type ApiRequirementStatus,
  type ApiResearchItem,
  type ApiSourceType,
  type BackendCostArea,
  type BackendCostProvider,
  type BackendEnvironment,
  type BackendHostingRequirement,
  type BackendProviderEstimate,
  type BackendReliabilityKind,
  type BackendReliabilitySignal,
  type BackendRequirementGroup,
  type BackendSecurityCheck,
  type BackendSeverity,
  type BackendSourceType,
  type BackendStatus,
  type BackendStorageKind,
  type BackendStorageProfile,
  type BackendSuggestion,
  type BackendUsageSnapshot,
  type BackendUsageSnapshotKind,
  type FrontendAccessibilityCheck,
  type FrontendComponent,
  type FrontendFlow,
  type FrontendPerformanceSignal,
  type FrontendScreen,
  type FrontendSourceType,
  type FrontendStateDefinition,
  type FrontendStatus,
  type FrontendSuggestion,
  type FrontendVisualSystemItem,
  type Note,
  type NoteCategory,
  type Priority,
  type Task,
  type Decision,
  type WarMapNode,
} from "@/lib/types";
import { cn, formatDate, nowIso } from "@/lib/utils";

const dashboardCopy: Record<NoteCategory, { title: string; accent: string }> = {
  "Original Idea": { title: "Original Idea Map", accent: "#35d5ff" },
  "Product Vision": { title: "Product Vision", accent: "#35d5ff" },
  "Design Notes": { title: "Design Dashboard", accent: "#f6c65b" },
  Frontend: { title: "Frontend Map", accent: "#7ef0a2" },
  Backend: { title: "Backend Map", accent: "#9d8cff" },
  Database: { title: "Database Map", accent: "#35d5ff" },
  "APIs & Integrations": { title: "Integrations Dashboard", accent: "#35d5ff" },
  Testing: { title: "Testing Dashboard", accent: "#7ef0a2" },
  Bugs: { title: "Bug Triage", accent: "#ff6b7a" },
  Research: { title: "Research Board", accent: "#9d8cff" },
  Decisions: { title: "Decision Dashboard", accent: "#f6c65b" },
  "Version History": { title: "Version Timeline", accent: "#ff6b7a" },
};

const fieldClass = "h-9 min-w-0 rounded border border-slate-800 bg-board-950 px-2 text-xs text-slate-300 outline-none placeholder:text-slate-600 focus:border-accent-400/40";

export function NotebookCategoryDashboard({ category }: { category: NoteCategory }) {
  return (
    <main className="flex h-full min-h-0 flex-col overflow-hidden bg-board-950">
      <NotebookCategoryHeader category={category} />
      <NotebookCategoryDashboardContent category={category} />
    </main>
  );
}

function NotebookCategoryHeader({ category }: { category: NoteCategory }) {
  const addNote = useWarRoomStore((state) => state.addNote);
  const setActiveWarMapView = useWarRoomStore((state) => state.setActiveWarMapView);
  const meta = dashboardCopy[category];
  const Icon = categoryIcons[category];

  return (
    <div className="border-b border-slate-800 bg-board-900/80 px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded border"
            style={{ borderColor: `${meta.accent}66`, background: `${meta.accent}16`, color: meta.accent }}
          >
            <Icon size={18} />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] uppercase text-slate-500">Notebook Dashboard</div>
            <h2 className="truncate text-lg font-semibold text-slate-100">{meta.title}</h2>
          </div>
        </div>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          <ControlButton variant="ghost" onClick={() => setActiveWarMapView("overview")}>
            <ArrowLeft size={14} /> WarMap
          </ControlButton>
          <ControlButton onClick={() => addNote({ title: `${category} note`, body: "", category })}>
            <Plus size={14} /> Note
          </ControlButton>
        </div>
      </div>
    </div>
  );
}

export function NotebookCategoryDashboardContent({ category }: { category: NoteCategory }) {
  const notes = useWarRoomStore((state) => state.notes);
  const tasks = useWarRoomStore((state) => state.tasks);
  const decisions = useWarRoomStore((state) => state.decisions);
  const activities = useWarRoomStore((state) => state.activities);
  const nodes = useWarRoomStore((state) => state.nodes);
  const addTask = useWarRoomStore((state) => state.addTask);
  const addDecision = useWarRoomStore((state) => state.addDecision);
  const categoryNotes = notes.filter((note) => noteMatchesDashboardCategory(note, category));
  const categoryTasks = tasks.filter((task) =>
    category === "Frontend"
      ? task.category === "Frontend" || task.category === "Design"
      : task.category === category || task.category === category.replace(" Notes", ""),
  );
  const linkedNodeIds = new Set(categoryNotes.flatMap((note) => note.linkedNodeIds));
  const linkedNodes = nodes.filter((node) => linkedNodeIds.has(node.id) || node.targetCategory === category);
  const recentActivities = activities
    .filter((activity) => activity.description.includes(category) || activity.type === activityTypeFor(category))
    .slice(0, 8);

  if (category === "Version History") {
    return <VersionHistoryDashboard />;
  }

  if (category === "APIs & Integrations") {
    return <ApiIntegrationsDashboard notes={notes} nodes={nodes} />;
  }

  if (category === "Backend") {
    return (
      <BackendDashboard
        notes={notes}
        tasks={tasks}
        decisions={decisions}
        nodes={nodes}
      />
    );
  }

  if (category === "Frontend") {
    return (
      <FrontendDashboard
        notes={notes}
        tasks={tasks}
        decisions={decisions}
        nodes={nodes}
      />
    );
  }

  return (
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_320px] gap-3 overflow-y-auto p-3 max-xl:grid-cols-1">
        <section className="grid auto-rows-min grid-cols-3 gap-3 max-lg:grid-cols-1">
          <MetricCard label="Notes" value={categoryNotes.length} tone="cyan" />
          <MetricCard label="Tasks" value={categoryTasks.length} tone="green" />
          <MetricCard label="Linked nodes" value={linkedNodes.length} tone="violet" />
          {renderPrimaryDashboard({
            category,
            notes: categoryNotes,
            tasks: categoryTasks,
            decisions,
            activities,
            onAddTask: () => addTask({ title: `${category} task`, category, status: "Backlog" }),
            onAddDecision: () => addDecision({ title: `${category} decision`, linkedNoteIds: categoryNotes.slice(0, 1).map((note) => note.id) }),
          })}
        </section>

        <aside className="min-h-0 space-y-3">
          <DashboardPanel title="Pinned Notes" icon={<Lightbulb size={14} />}>
            <ItemList
              empty="No important notes yet"
              items={categoryNotes.filter((note) => note.important).map((note) => ({
                id: note.id,
                title: note.title,
                meta: formatDate(note.updatedAt),
              }))}
            />
          </DashboardPanel>
          <DashboardPanel title="Linked Nodes" icon={<GitBranch size={14} />}>
            <ItemList
              empty="No linked map nodes"
              items={linkedNodes.map((node) => ({
                id: node.id,
                title: node.title,
                meta: node.category,
              }))}
            />
          </DashboardPanel>
          <DashboardPanel title="Recent Signals" icon={<Search size={14} />}>
            <ItemList
              empty="No recent activity"
              items={recentActivities.map((activity) => ({
                id: activity.id,
                title: activity.title,
                meta: formatDate(activity.timestamp),
              }))}
            />
          </DashboardPanel>
        </aside>
      </div>
  );
}

type FrontendDashboardTab = "overview" | "screens" | "components" | "states" | "design" | "quality";

const frontendTabs: Array<{ id: FrontendDashboardTab; label: string; icon: ReactNode }> = [
  { id: "overview", label: "Overview", icon: <Gauge size={14} /> },
  { id: "screens", label: "Screens & Flows", icon: <Table2 size={14} /> },
  { id: "components", label: "Components", icon: <Server size={14} /> },
  { id: "states", label: "States & Behavior", icon: <GitBranch size={14} /> },
  { id: "design", label: "Design System", icon: <Lightbulb size={14} /> },
  { id: "quality", label: "Quality & Handoff", icon: <ShieldCheck size={14} /> },
];

const coreVisualSystemKinds = ["Typography", "Spacing", "Color semantics", "Radius", "Motion"] as const;

function FrontendDashboard({
  notes,
  tasks,
  decisions,
  nodes,
}: {
  notes: Note[];
  tasks: Task[];
  decisions: Decision[];
  nodes: WarMapNode[];
}) {
  const [activeTab, setActiveTab] = useState<FrontendDashboardTab>("overview");
  const screens = useWarRoomStore((state) => state.frontendScreens);
  const flows = useWarRoomStore((state) => state.frontendFlows);
  const components = useWarRoomStore((state) => state.frontendComponents);
  const states = useWarRoomStore((state) => state.frontendStates);
  const visualItems = useWarRoomStore((state) => state.frontendVisualSystemItems);
  const a11yChecks = useWarRoomStore((state) => state.frontendAccessibilityChecks);
  const performanceSignals = useWarRoomStore((state) => state.frontendPerformanceSignals);
  const addScreen = useWarRoomStore((state) => state.addFrontendScreen);
  const updateScreen = useWarRoomStore((state) => state.updateFrontendScreen);
  const deleteScreen = useWarRoomStore((state) => state.deleteFrontendScreen);
  const addFlow = useWarRoomStore((state) => state.addFrontendFlow);
  const updateFlow = useWarRoomStore((state) => state.updateFrontendFlow);
  const deleteFlow = useWarRoomStore((state) => state.deleteFrontendFlow);
  const addComponent = useWarRoomStore((state) => state.addFrontendComponent);
  const updateComponent = useWarRoomStore((state) => state.updateFrontendComponent);
  const deleteComponent = useWarRoomStore((state) => state.deleteFrontendComponent);
  const addState = useWarRoomStore((state) => state.addFrontendState);
  const updateState = useWarRoomStore((state) => state.updateFrontendState);
  const deleteState = useWarRoomStore((state) => state.deleteFrontendState);
  const addVisualItem = useWarRoomStore((state) => state.addFrontendVisualSystemItem);
  const updateVisualItem = useWarRoomStore((state) => state.updateFrontendVisualSystemItem);
  const deleteVisualItem = useWarRoomStore((state) => state.deleteFrontendVisualSystemItem);
  const addA11yCheck = useWarRoomStore((state) => state.addFrontendAccessibilityCheck);
  const updateA11yCheck = useWarRoomStore((state) => state.updateFrontendAccessibilityCheck);
  const deleteA11yCheck = useWarRoomStore((state) => state.deleteFrontendAccessibilityCheck);
  const addPerformanceSignal = useWarRoomStore((state) => state.addFrontendPerformanceSignal);
  const updatePerformanceSignal = useWarRoomStore((state) => state.updateFrontendPerformanceSignal);
  const deletePerformanceSignal = useWarRoomStore((state) => state.deleteFrontendPerformanceSignal);
  const acceptSuggestion = useWarRoomStore((state) => state.acceptFrontendSuggestion);

  const frontendNodes = useMemo(() => frontendRelevantNodes(nodes), [nodes]);
  const frontendNotes = notes.filter((note) => note.category === "Frontend" || note.category === "Design Notes");
  const frontendTasks = tasks.filter((task) => task.category === "Frontend" || task.category === "Design");
  const frontendDecisions = decisions.filter((decision) =>
    decision.linkedNodeId ? frontendNodes.some((node) => node.id === decision.linkedNodeId) : decision.linkedNoteIds.some((noteId) => frontendNotes.some((note) => note.id === noteId)),
  );
  const readiness = frontendReadiness(screens, components, states, visualItems, a11yChecks, performanceSignals);
  const suggestions = useMemo(
    () => inferFrontendSuggestions(frontendNodes, screens, states, visualItems, a11yChecks, performanceSignals),
    [a11yChecks, frontendNodes, performanceSignals, screens, states, visualItems],
  );
  const stateCoverage = stateCoverageSummary(screens, states);
  const visualSummary = visualSystemSummary(visualItems);
  const handoffReady = frontendTasks.filter((task) => task.agentReady).length;
  const a11yBlockers = a11yChecks.filter((check) => check.status === "Blocked" || check.status === "Missing").length;

  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-3">
      <section className="mb-3 grid grid-cols-6 gap-3 max-2xl:grid-cols-3 max-lg:grid-cols-2 max-sm:grid-cols-1">
        <FrontendMetric label="Interface readiness" value={`${readiness.percent}%`} source="Inferred" tone="cyan" />
        <FrontendMetric label="Screens covered" value={`${screens.length}/${Math.max(frontendNodes.length, screens.length) || 1}`} source={screens.length ? "Manual" : "Inferred"} tone="green" />
        <FrontendMetric label="State coverage" value={`${stateCoverage.percent}%`} source={states.length ? "Manual" : "Inferred"} tone="amber" />
        <FrontendMetric label="A11y blockers" value={a11yBlockers} source={a11yChecks.length ? "Manual" : "Inferred"} tone="violet" />
        <FrontendMetric label="Visual system" value={visualSummary.label} source={visualSummary.sourceType} tone="cyan" />
        <FrontendMetric label="AI handoff ready" value={handoffReady} source={frontendTasks.length ? "Manual" : "Inferred"} tone="green" />
      </section>

      <div className="mb-3 flex flex-wrap gap-1">
        {frontendTabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded border px-3 text-xs",
              activeTab === tab.id
                ? "border-success-300/30 bg-success-300/10 text-success-100"
                : "border-slate-800 bg-board-950/70 text-slate-400 hover:border-slate-600 hover:text-slate-100",
            )}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "overview" && (
        <FrontendOverviewTab
          nodes={frontendNodes}
          notes={frontendNotes}
          tasks={frontendTasks}
          decisions={frontendDecisions}
          screens={screens}
          components={components}
          states={states}
          blockers={a11yChecks.filter((check) => check.status === "Blocked" || check.status === "Missing")}
          suggestions={suggestions}
          readiness={readiness}
          onAcceptSuggestion={acceptSuggestion}
        />
      )}
      {activeTab === "screens" && (
        <FrontendScreensTab
          screens={screens}
          flows={flows}
          components={components}
          states={states}
          nodes={frontendNodes}
          onAddScreen={() => addScreen({ name: "New screen", status: "Planned" })}
          onUpdateScreen={updateScreen}
          onDeleteScreen={deleteScreen}
          onAddFlow={() => addFlow({ name: "New flow", status: "Planned" })}
          onUpdateFlow={updateFlow}
          onDeleteFlow={deleteFlow}
        />
      )}
      {activeTab === "components" && (
        <FrontendComponentsTab
          components={components}
          screens={screens}
          nodes={frontendNodes}
          onAdd={() => addComponent({ name: "New component", status: "Planned" })}
          onUpdate={updateComponent}
          onDelete={deleteComponent}
        />
      )}
      {activeTab === "states" && (
        <FrontendStatesTab
          states={states}
          screens={screens}
          components={components}
          nodes={frontendNodes}
          onAdd={() => addState({ name: "Loading state", kind: "Loading", status: "Missing" })}
          onUpdate={updateState}
          onDelete={deleteState}
        />
      )}
      {activeTab === "design" && (
        <FrontendDesignSystemTab
          visualItems={visualItems}
          notes={frontendNotes}
          nodes={frontendNodes}
          onAdd={() => addVisualItem({ name: "Design token", kind: "Token", status: "Planned" })}
          onUpdate={updateVisualItem}
          onDelete={deleteVisualItem}
        />
      )}
      {activeTab === "quality" && (
        <FrontendQualityTab
          checks={a11yChecks}
          signals={performanceSignals}
          tasks={frontendTasks}
          nodes={frontendNodes}
          onAddCheck={() => addA11yCheck({ title: "Keyboard navigation", pattern: "Tabs / toolbar", status: "Missing" })}
          onUpdateCheck={updateA11yCheck}
          onDeleteCheck={deleteA11yCheck}
          onAddSignal={() => addPerformanceSignal({ title: "Core Web Vitals budget", kind: "Instrumentation", status: "Missing" })}
          onUpdateSignal={updatePerformanceSignal}
          onDeleteSignal={deletePerformanceSignal}
        />
      )}
    </div>
  );
}

function FrontendOverviewTab({
  nodes,
  notes,
  tasks,
  decisions,
  screens,
  components,
  states,
  blockers,
  suggestions,
  readiness,
  onAcceptSuggestion,
}: {
  nodes: WarMapNode[];
  notes: Note[];
  tasks: Task[];
  decisions: Decision[];
  screens: FrontendScreen[];
  components: FrontendComponent[];
  states: FrontendStateDefinition[];
  blockers: FrontendAccessibilityCheck[];
  suggestions: FrontendSuggestion[];
  readiness: { percent: number; completed: number; total: number };
  onAcceptSuggestion: (suggestion: FrontendSuggestion) => void;
}) {
  return (
    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_340px]">
      <section className="space-y-3">
        <DashboardPanel title="Screen Inventory" icon={<Gauge size={14} />}>
          <div className="grid gap-3 lg:grid-cols-[220px_minmax(0,1fr)]">
            <div className="rounded border border-slate-800 bg-board-950/70 p-3">
              <div className="text-[11px] uppercase text-slate-500">Interface checklist</div>
              <div className="mt-2 text-3xl font-semibold text-slate-100">{readiness.percent}%</div>
              <div className="mt-1 text-xs text-slate-500">{readiness.completed} of {readiness.total} signals ready</div>
              <SourceBadge source="Inferred" className="mt-3" />
            </div>
            <div className="grid gap-2 md:grid-cols-2">
              {(screens.length ? screens : nodes.slice(0, 6).map((node) => virtualScreenFromNode(node))).map((screen) => (
                <div key={screen.id} className="rounded border border-slate-800 bg-board-950/70 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="truncate text-sm font-medium text-slate-200">{screen.name}</div>
                    <FrontendStatusPill status={screen.status} />
                  </div>
                  <div className="mt-1 truncate text-xs text-slate-500">{screen.route || screen.purpose || "Screen intent not described"}</div>
                </div>
              ))}
            </div>
          </div>
        </DashboardPanel>
        <DashboardPanel title="WarMap Frontend Suggestions" icon={<Wand2 size={14} />}>
          {!suggestions.length ? (
            <EmptyState title="No frontend suggestions" body="Frontend and design map nodes will surface interface requirements here." />
          ) : (
            <div className="grid gap-2 md:grid-cols-2">
              {suggestions.map((suggestion) => (
                <article key={suggestion.id} className="rounded border border-slate-800 bg-board-950/70 p-3">
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-slate-100">{suggestion.title}</div>
                      <div className="mt-1 text-[10px] uppercase text-slate-600">{suggestion.kind}</div>
                    </div>
                    <ControlButton onClick={() => onAcceptSuggestion(suggestion)} className="h-8 px-2 text-xs"><Plus size={12} /> Add</ControlButton>
                  </div>
                  <p className="text-xs leading-5 text-slate-500">{suggestion.detail}</p>
                  <SourceBadge source={suggestion.sourceType} className="mt-2" />
                </article>
              ))}
            </div>
          )}
        </DashboardPanel>
      </section>
      <aside className="space-y-3">
        <DashboardPanel title="Open Interface Blockers" icon={<AlertTriangle size={14} />}>
          <ItemList empty="No missing or blocked accessibility checks" items={blockers.slice(0, 6).map((item) => ({ id: item.id, title: item.title, meta: `${item.severity} / ${item.status}` }))} />
        </DashboardPanel>
        <DashboardPanel title="Linked Frontend Nodes" icon={<GitBranch size={14} />}>
          <ItemList empty="No frontend or design nodes yet" items={nodes.slice(0, 8).map((node) => ({ id: node.id, title: node.title, meta: node.category }))} />
        </DashboardPanel>
        <DashboardPanel title="Recent Interface Work" icon={<Clock3 size={14} />}>
          <ItemList
            empty="No frontend notes, tasks, or decisions"
            items={[
              ...notes.slice(0, 3).map((note) => ({ id: note.id, title: note.title, meta: `${note.interfaceFacet ?? note.category} / ${formatDate(note.updatedAt)}` })),
              ...tasks.slice(0, 3).map((task) => ({ id: task.id, title: task.title, meta: `${task.priority} / ${task.status}` })),
              ...decisions.slice(0, 2).map((decision) => ({ id: decision.id, title: decision.title, meta: `Decision / ${decision.status}` })),
            ]}
          />
        </DashboardPanel>
        <DashboardPanel title="Reuse Snapshot" icon={<Table2 size={14} />}>
          <div className="grid gap-2">
            <SmallStat label="Screens" value={`${screens.length}`} />
            <SmallStat label="Components" value={`${components.length}`} />
            <SmallStat label="States" value={`${states.length}`} />
          </div>
        </DashboardPanel>
      </aside>
    </div>
  );
}

function FrontendScreensTab({
  screens,
  flows,
  components,
  states,
  nodes,
  onAddScreen,
  onUpdateScreen,
  onDeleteScreen,
  onAddFlow,
  onUpdateFlow,
  onDeleteFlow,
}: {
  screens: FrontendScreen[];
  flows: FrontendFlow[];
  components: FrontendComponent[];
  states: FrontendStateDefinition[];
  nodes: WarMapNode[];
  onAddScreen: () => void;
  onUpdateScreen: (id: string, patch: Partial<FrontendScreen>) => void;
  onDeleteScreen: (id: string) => void;
  onAddFlow: () => void;
  onUpdateFlow: (id: string, patch: Partial<FrontendFlow>) => void;
  onDeleteFlow: (id: string) => void;
}) {
  return (
    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_360px]">
      <DashboardPanel title="Screens" icon={<Table2 size={14} />} actionLabel="Screen" onAction={onAddScreen}>
        {!screens.length ? (
          <EmptyState title="No screens tracked" body="Add screen definitions with route, purpose, flows, components, and required states." />
        ) : (
          <div className="space-y-2">
            {screens.map((screen) => (
              <FrontendScreenRow key={screen.id} screen={screen} flows={flows} components={components} states={states} nodes={nodes} onUpdate={onUpdateScreen} onDelete={onDeleteScreen} />
            ))}
          </div>
        )}
      </DashboardPanel>
      <DashboardPanel title="Flows" icon={<GitBranch size={14} />} actionLabel="Flow" onAction={onAddFlow}>
        {!flows.length ? (
          <EmptyState title="No flows tracked" body="Describe how users enter, move through, and leave screens." />
        ) : (
          <div className="space-y-2">
            {flows.map((flow) => (
              <FrontendFlowRow key={flow.id} flow={flow} screens={screens} nodes={nodes} onUpdate={onUpdateFlow} onDelete={onDeleteFlow} />
            ))}
          </div>
        )}
      </DashboardPanel>
    </div>
  );
}

function FrontendScreenRow({
  screen,
  flows,
  components,
  states,
  nodes,
  onUpdate,
  onDelete,
}: {
  screen: FrontendScreen;
  flows: FrontendFlow[];
  components: FrontendComponent[];
  states: FrontendStateDefinition[];
  nodes: WarMapNode[];
  onUpdate: (id: string, patch: Partial<FrontendScreen>) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <article className="rounded border border-slate-800 bg-board-900/70 p-3">
      <div className="grid gap-2 xl:grid-cols-[1fr_160px_130px_110px_auto]">
        <input value={screen.name} onChange={(event) => onUpdate(screen.id, { name: event.target.value })} className={fieldClass} />
        <input value={screen.route} onChange={(event) => onUpdate(screen.id, { route: event.target.value })} placeholder="Route or surface" className={fieldClass} />
        <FrontendStatusSelect value={screen.status} onChange={(status) => onUpdate(screen.id, { status })} />
        <FrontendSourceSelect value={screen.sourceType} onChange={(sourceType) => onUpdate(screen.id, { sourceType })} />
        <DeleteButton title="Delete screen" onClick={() => onDelete(screen.id)} />
      </div>
      <textarea value={screen.purpose} onChange={(event) => onUpdate(screen.id, { purpose: event.target.value })} placeholder="Screen purpose and constraints" rows={2} className={cn(fieldClass, "mt-2 h-auto resize-none py-2")} />
      <div className="mt-2 grid gap-2 xl:grid-cols-4">
        <IdMultiSelect label="Flows" value={screen.flowIds} options={flows.map((flow) => ({ id: flow.id, title: flow.name }))} onChange={(flowIds) => onUpdate(screen.id, { flowIds })} />
        <IdMultiSelect label="Components" value={screen.componentIds} options={components.map((component) => ({ id: component.id, title: component.name }))} onChange={(componentIds) => onUpdate(screen.id, { componentIds })} />
        <IdMultiSelect label="States" value={screen.stateIds} options={states.map((state) => ({ id: state.id, title: state.name }))} onChange={(stateIds) => onUpdate(screen.id, { stateIds })} />
        <FrontendNodeSelect nodes={nodes} linkedNodeIds={screen.linkedNodeIds} onChange={(linkedNodeIds) => onUpdate(screen.id, { linkedNodeIds })} />
      </div>
    </article>
  );
}

function FrontendFlowRow({ flow, screens, nodes, onUpdate, onDelete }: { flow: FrontendFlow; screens: FrontendScreen[]; nodes: WarMapNode[]; onUpdate: (id: string, patch: Partial<FrontendFlow>) => void; onDelete: (id: string) => void }) {
  return (
    <article className="rounded border border-slate-800 bg-board-950/70 p-2">
      <div className="grid gap-2 md:grid-cols-[1fr_120px_auto]">
        <input value={flow.name} onChange={(event) => onUpdate(flow.id, { name: event.target.value })} className={fieldClass} />
        <FrontendStatusSelect value={flow.status} onChange={(status) => onUpdate(flow.id, { status })} />
        <DeleteButton title="Delete flow" onClick={() => onDelete(flow.id)} />
      </div>
      <div className="mt-2 grid gap-2 md:grid-cols-2">
        <select value={flow.entryScreenId ?? ""} onChange={(event) => onUpdate(flow.id, { entryScreenId: event.target.value || undefined })} className={fieldClass}>
          <option value="">Entry screen</option>
          {screens.map((screen) => <option key={screen.id} value={screen.id}>{screen.name}</option>)}
        </select>
        <select value={flow.exitScreenId ?? ""} onChange={(event) => onUpdate(flow.id, { exitScreenId: event.target.value || undefined })} className={fieldClass}>
          <option value="">Exit screen</option>
          {screens.map((screen) => <option key={screen.id} value={screen.id}>{screen.name}</option>)}
        </select>
      </div>
      <input value={flow.trigger} onChange={(event) => onUpdate(flow.id, { trigger: event.target.value })} placeholder="Trigger or intent" className={cn(fieldClass, "mt-2 w-full")} />
      <FrontendNodeSelect nodes={nodes} linkedNodeIds={flow.linkedNodeIds} onChange={(linkedNodeIds) => onUpdate(flow.id, { linkedNodeIds })} className="mt-2" />
    </article>
  );
}

function FrontendComponentsTab({ components, screens, nodes, onAdd, onUpdate, onDelete }: { components: FrontendComponent[]; screens: FrontendScreen[]; nodes: WarMapNode[]; onAdd: () => void; onUpdate: (id: string, patch: Partial<FrontendComponent>) => void; onDelete: (id: string) => void }) {
  return (
    <DashboardPanel title="Component Inventory" icon={<Server size={14} />} actionLabel="Component" onAction={onAdd}>
      {!components.length ? (
        <EmptyState title="No components tracked" body="Track reusable components, usage, behavior constraints, tokens, and accessibility needs." />
      ) : (
        <div className="space-y-2">
          {components.map((component) => (
            <article key={component.id} className="rounded border border-slate-800 bg-board-900/70 p-3">
              <div className="grid gap-2 xl:grid-cols-[1fr_130px_130px_110px_auto]">
                <input value={component.name} onChange={(event) => onUpdate(component.id, { name: event.target.value })} className={fieldClass} />
                <FrontendStatusSelect value={component.maturity} onChange={(maturity) => onUpdate(component.id, { maturity, status: maturity })} />
                <FrontendStatusSelect value={component.status} onChange={(status) => onUpdate(component.id, { status })} />
                <FrontendSourceSelect value={component.sourceType} onChange={(sourceType) => onUpdate(component.id, { sourceType })} />
                <DeleteButton title="Delete component" onClick={() => onDelete(component.id)} />
              </div>
              <div className="mt-2 grid gap-2 xl:grid-cols-3">
                <input value={component.role} onChange={(event) => onUpdate(component.id, { role: event.target.value })} placeholder="Role" className={fieldClass} />
                <input value={component.tokenRefs} onChange={(event) => onUpdate(component.id, { tokenRefs: event.target.value })} placeholder="Token/style refs" className={fieldClass} />
                <IdMultiSelect label="Screen usage" value={component.screenIds} options={screens.map((screen) => ({ id: screen.id, title: screen.name }))} onChange={(screenIds) => onUpdate(component.id, { screenIds })} />
              </div>
              <div className="mt-2 grid gap-2 xl:grid-cols-3">
                <textarea value={component.behaviorConstraints} onChange={(event) => onUpdate(component.id, { behaviorConstraints: event.target.value })} placeholder="Behavior constraints" rows={2} className={cn(fieldClass, "h-auto resize-none py-2")} />
                <textarea value={component.accessibilityNeeds} onChange={(event) => onUpdate(component.id, { accessibilityNeeds: event.target.value })} placeholder="Accessibility needs" rows={2} className={cn(fieldClass, "h-auto resize-none py-2")} />
                <FrontendNodeSelect nodes={nodes} linkedNodeIds={component.linkedNodeIds} onChange={(linkedNodeIds) => onUpdate(component.id, { linkedNodeIds })} />
              </div>
            </article>
          ))}
        </div>
      )}
    </DashboardPanel>
  );
}

function FrontendStatesTab({ states, screens, components, nodes, onAdd, onUpdate, onDelete }: { states: FrontendStateDefinition[]; screens: FrontendScreen[]; components: FrontendComponent[]; nodes: WarMapNode[]; onAdd: () => void; onUpdate: (id: string, patch: Partial<FrontendStateDefinition>) => void; onDelete: (id: string) => void }) {
  const missingKinds = frontendStateKinds.filter((kind) => !states.some((state) => state.kind === kind));
  return (
    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_300px]">
      <DashboardPanel title="State Definitions" icon={<GitBranch size={14} />} actionLabel="State" onAction={onAdd}>
        {!states.length ? (
          <EmptyState title="No UI states tracked" body="Represent loading, empty, error, success, blocked, permission-limited, destructive, and edge cases." />
        ) : (
          <div className="space-y-2">
            {states.map((stateItem) => (
              <article key={stateItem.id} className="rounded border border-slate-800 bg-board-900/70 p-3">
                <div className="grid gap-2 xl:grid-cols-[1fr_150px_130px_110px_auto]">
                  <input value={stateItem.name} onChange={(event) => onUpdate(stateItem.id, { name: event.target.value })} className={fieldClass} />
                  <select value={stateItem.kind} onChange={(event) => onUpdate(stateItem.id, { kind: event.target.value as FrontendStateDefinition["kind"] })} className={fieldClass}>
                    {frontendStateKinds.map((kind) => <option key={kind}>{kind}</option>)}
                  </select>
                  <FrontendStatusSelect value={stateItem.status} onChange={(status) => onUpdate(stateItem.id, { status })} />
                  <FrontendSourceSelect value={stateItem.sourceType} onChange={(sourceType) => onUpdate(stateItem.id, { sourceType })} />
                  <DeleteButton title="Delete state" onClick={() => onDelete(stateItem.id)} />
                </div>
                <div className="mt-2 grid gap-2 xl:grid-cols-4">
                  <select value={stateItem.screenId ?? ""} onChange={(event) => onUpdate(stateItem.id, { screenId: event.target.value || undefined })} className={fieldClass}>
                    <option value="">Screen</option>
                    {screens.map((screen) => <option key={screen.id} value={screen.id}>{screen.name}</option>)}
                  </select>
                  <select value={stateItem.componentId ?? ""} onChange={(event) => onUpdate(stateItem.id, { componentId: event.target.value || undefined })} className={fieldClass}>
                    <option value="">Component</option>
                    {components.map((component) => <option key={component.id} value={component.id}>{component.name}</option>)}
                  </select>
                  <input value={stateItem.expectedBehavior} onChange={(event) => onUpdate(stateItem.id, { expectedBehavior: event.target.value })} placeholder="Expected behavior" className={fieldClass} />
                  <FrontendNodeSelect nodes={nodes} linkedNodeIds={stateItem.linkedNodeIds} onChange={(linkedNodeIds) => onUpdate(stateItem.id, { linkedNodeIds })} />
                </div>
              </article>
            ))}
          </div>
        )}
      </DashboardPanel>
      <DashboardPanel title="Missing State Kinds" icon={<AlertTriangle size={14} />}>
        <ItemList empty="All expected state kinds are represented" items={missingKinds.map((kind) => ({ id: kind, title: kind, meta: "Missing" }))} />
      </DashboardPanel>
    </div>
  );
}

function FrontendDesignSystemTab({ visualItems, notes, nodes, onAdd, onUpdate, onDelete }: { visualItems: FrontendVisualSystemItem[]; notes: Note[]; nodes: WarMapNode[]; onAdd: () => void; onUpdate: (id: string, patch: Partial<FrontendVisualSystemItem>) => void; onDelete: (id: string) => void }) {
  const legacyDesignNotes = notes.filter((note) => note.category === "Design Notes");
  return (
    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_320px]">
      <DashboardPanel title="Visual System" icon={<Lightbulb size={14} />} actionLabel="Item" onAction={onAdd}>
        {!visualItems.length ? (
          <EmptyState title="No visual-system records" body="Track tokens, typography, spacing, color semantics, radius, elevation, and motion." />
        ) : (
          <div className="space-y-2">
            {visualItems.map((item) => (
              <article key={item.id} className="rounded border border-slate-800 bg-board-900/70 p-3">
                <div className="grid gap-2 xl:grid-cols-[1fr_160px_130px_110px_auto]">
                  <input value={item.name} onChange={(event) => onUpdate(item.id, { name: event.target.value })} className={fieldClass} />
                  <select value={item.kind} onChange={(event) => onUpdate(item.id, { kind: event.target.value as FrontendVisualSystemItem["kind"] })} className={fieldClass}>
                    {frontendVisualSystemKinds.map((kind) => <option key={kind}>{kind}</option>)}
                  </select>
                  <FrontendStatusSelect value={item.status} onChange={(status) => onUpdate(item.id, { status })} />
                  <FrontendSourceSelect value={item.sourceType} onChange={(sourceType) => onUpdate(item.id, { sourceType })} />
                  <DeleteButton title="Delete item" onClick={() => onDelete(item.id)} />
                </div>
                <div className="mt-2 grid gap-2 xl:grid-cols-3">
                  <input value={item.value} onChange={(event) => onUpdate(item.id, { value: event.target.value })} placeholder="Value" className={fieldClass} />
                  <input value={item.usage} onChange={(event) => onUpdate(item.id, { usage: event.target.value })} placeholder="Usage" className={fieldClass} />
                  <FrontendNodeSelect nodes={nodes} linkedNodeIds={item.linkedNodeIds} onChange={(linkedNodeIds) => onUpdate(item.id, { linkedNodeIds })} />
                </div>
              </article>
            ))}
          </div>
        )}
      </DashboardPanel>
      <aside className="space-y-3">
        <DashboardPanel title="Core System Coverage" icon={<ClipboardCheck size={14} />}>
          <ItemList empty="Core visual-system concerns are represented" items={coreVisualSystemKinds.map((kind) => ({ id: kind, title: kind, meta: visualItems.some((item) => item.kind === kind) ? "Tracked" : "Missing" }))} />
        </DashboardPanel>
        <DashboardPanel title="Legacy Design Notes" icon={<Lightbulb size={14} />}>
          <ItemList empty="No legacy Design Notes" items={legacyDesignNotes.slice(0, 8).map((note) => ({ id: note.id, title: note.title, meta: `${note.interfaceFacet ?? "Design"} / ${formatDate(note.updatedAt)}` }))} />
        </DashboardPanel>
      </aside>
    </div>
  );
}

function FrontendQualityTab({ checks, signals, tasks, nodes, onAddCheck, onUpdateCheck, onDeleteCheck, onAddSignal, onUpdateSignal, onDeleteSignal }: { checks: FrontendAccessibilityCheck[]; signals: FrontendPerformanceSignal[]; tasks: Task[]; nodes: WarMapNode[]; onAddCheck: () => void; onUpdateCheck: (id: string, patch: Partial<FrontendAccessibilityCheck>) => void; onDeleteCheck: (id: string) => void; onAddSignal: () => void; onUpdateSignal: (id: string, patch: Partial<FrontendPerformanceSignal>) => void; onDeleteSignal: (id: string) => void }) {
  return (
    <div className="grid gap-3 xl:grid-cols-2">
      <DashboardPanel title="Accessibility Readiness" icon={<ShieldCheck size={14} />} actionLabel="Check" onAction={onAddCheck}>
        {!checks.length ? (
          <EmptyState title="No accessibility checks" body="Track tabs, toolbars, navigation, grids, panels, and resizable regions with evidence." />
        ) : (
          <div className="space-y-2">
            {checks.map((check) => (
              <article key={check.id} className="rounded border border-slate-800 bg-board-900/70 p-3">
                <div className="grid gap-2 xl:grid-cols-[1fr_150px_120px_120px_auto]">
                  <input value={check.title} onChange={(event) => onUpdateCheck(check.id, { title: event.target.value })} className={fieldClass} />
                  <input value={check.pattern} onChange={(event) => onUpdateCheck(check.id, { pattern: event.target.value })} placeholder="ARIA pattern" className={fieldClass} />
                  <select value={check.severity} onChange={(event) => onUpdateCheck(check.id, { severity: event.target.value as FrontendAccessibilityCheck["severity"] })} className={fieldClass}>
                    {backendSeverities.map((severity) => <option key={severity}>{severity}</option>)}
                  </select>
                  <FrontendStatusSelect value={check.status} onChange={(status) => onUpdateCheck(check.id, { status })} />
                  <DeleteButton title="Delete check" onClick={() => onDeleteCheck(check.id)} />
                </div>
                <FrontendNodeSelect nodes={nodes} linkedNodeIds={check.linkedNodeIds} onChange={(linkedNodeIds) => onUpdateCheck(check.id, { linkedNodeIds })} className="mt-2" />
              </article>
            ))}
          </div>
        )}
      </DashboardPanel>
      <DashboardPanel title="Performance And Handoff" icon={<HeartPulse size={14} />} actionLabel="Signal" onAction={onAddSignal}>
        <div className="mb-3 grid gap-2 md:grid-cols-2">
          <SmallStat label="Agent-ready tasks" value={`${tasks.filter((task) => task.agentReady).length}/${tasks.length}`} />
          <SmallStat label="Perf signals" value={`${signals.length}`} />
        </div>
        {!signals.length ? (
          <EmptyState title="No performance signals" body="Track LCP, INP, CLS, budgets, and whether assumptions are measured locally or from telemetry." />
        ) : (
          <div className="space-y-2">
            {signals.map((signal) => (
              <article key={signal.id} className="rounded border border-slate-800 bg-board-900/70 p-3">
                <div className="grid gap-2 xl:grid-cols-[1fr_130px_120px_auto]">
                  <input value={signal.title} onChange={(event) => onUpdateSignal(signal.id, { title: event.target.value })} className={fieldClass} />
                  <select value={signal.kind} onChange={(event) => onUpdateSignal(signal.id, { kind: event.target.value as FrontendPerformanceSignal["kind"] })} className={fieldClass}>
                    {frontendPerformanceKinds.map((kind) => <option key={kind}>{kind}</option>)}
                  </select>
                  <FrontendStatusSelect value={signal.status} onChange={(status) => onUpdateSignal(signal.id, { status })} />
                  <DeleteButton title="Delete signal" onClick={() => onDeleteSignal(signal.id)} />
                </div>
                <div className="mt-2 grid gap-2 xl:grid-cols-4">
                  <input value={signal.budget} onChange={(event) => onUpdateSignal(signal.id, { budget: event.target.value })} placeholder="Budget" className={fieldClass} />
                  <input value={signal.currentValue} onChange={(event) => onUpdateSignal(signal.id, { currentValue: event.target.value })} placeholder="Current value" className={fieldClass} />
                  <select value={signal.measurementState} onChange={(event) => onUpdateSignal(signal.id, { measurementState: event.target.value as FrontendPerformanceSignal["measurementState"] })} className={fieldClass}>
                    {["Assumed", "Local", "Telemetry"].map((item) => <option key={item}>{item}</option>)}
                  </select>
                  <FrontendNodeSelect nodes={nodes} linkedNodeIds={signal.linkedNodeIds} onChange={(linkedNodeIds) => onUpdateSignal(signal.id, { linkedNodeIds })} />
                </div>
              </article>
            ))}
          </div>
        )}
      </DashboardPanel>
    </div>
  );
}

type BackendDashboardTab = "overview" | "requirements" | "costs" | "security" | "usage" | "ops";

const backendTabs: Array<{ id: BackendDashboardTab; label: string; icon: ReactNode }> = [
  { id: "overview", label: "Overview", icon: <Server size={14} /> },
  { id: "requirements", label: "Hosting Requirements", icon: <ClipboardCheck size={14} /> },
  { id: "costs", label: "Provider Costs", icon: <DollarSign size={14} /> },
  { id: "security", label: "Security Overview", icon: <ShieldCheck size={14} /> },
  { id: "usage", label: "Data & Usage", icon: <Database size={14} /> },
  { id: "ops", label: "Ops & Reliability", icon: <HeartPulse size={14} /> },
];

const securityControls = [
  "Authentication",
  "Authorization",
  "Input validation",
  "Secret management",
  "Encryption in transit",
  "Encryption at rest",
  "Rate limiting",
  "Audit logging",
  "Dependency review",
  "Backup protection",
];

const securityLoggingControls = [
  "Auth failures",
  "Authorization failures",
  "Validation failures",
  "Config changes",
  "Admin actions",
  "Data import / export",
  "Backend connection failures",
];

const defaultBackendCostRows: Array<
  Pick<BackendProviderEstimate, "provider" | "costArea" | "low" | "expected" | "high" | "assumptions" | "recommended" | "recommendationReason">
> = backendCostProviders.flatMap((provider) =>
  backendCostAreas.map((costArea) => {
    const base = provider === "Railway" ? 1.1 : provider === "Fly.io" ? 0.95 : 1;
    const expected = {
      "App compute": 18,
      Database: 20,
      Storage: 5,
      "Bandwidth / egress": 8,
      "Logs / observability": 10,
      "Background jobs": 12,
      "Support / governance": provider === "Render" ? 0 : provider === "Railway" ? 5 : 8,
    }[costArea] * base;
    return {
      provider,
      costArea,
      low: Math.round(expected * 0.45),
      expected: Math.round(expected),
      high: Math.round(expected * 2.8),
      assumptions: "Planning estimate until provider plan and telemetry are confirmed.",
      recommended: provider === "Render" && costArea === "App compute",
      recommendationReason: provider === "Render" ? "Straightforward web service plus managed database path for v1." : "",
    };
  }),
);

function BackendDashboard({
  notes,
  tasks,
  decisions,
  nodes,
}: {
  notes: Note[];
  tasks: Task[];
  decisions: Decision[];
  nodes: WarMapNode[];
}) {
  const [activeTab, setActiveTab] = useState<BackendDashboardTab>("overview");
  const hostingRequirements = useWarRoomStore((state) => state.backendHostingRequirements);
  const providerEstimates = useWarRoomStore((state) => state.backendProviderEstimates);
  const securityChecks = useWarRoomStore((state) => state.backendSecurityChecks);
  const storageProfiles = useWarRoomStore((state) => state.backendStorageProfiles);
  const usageSnapshots = useWarRoomStore((state) => state.backendUsageSnapshots);
  const reliabilitySignals = useWarRoomStore((state) => state.backendReliabilitySignals);
  const addHostingRequirement = useWarRoomStore((state) => state.addBackendHostingRequirement);
  const updateHostingRequirement = useWarRoomStore((state) => state.updateBackendHostingRequirement);
  const deleteHostingRequirement = useWarRoomStore((state) => state.deleteBackendHostingRequirement);
  const addProviderEstimate = useWarRoomStore((state) => state.addBackendProviderEstimate);
  const updateProviderEstimate = useWarRoomStore((state) => state.updateBackendProviderEstimate);
  const deleteProviderEstimate = useWarRoomStore((state) => state.deleteBackendProviderEstimate);
  const addSecurityCheck = useWarRoomStore((state) => state.addBackendSecurityCheck);
  const updateSecurityCheck = useWarRoomStore((state) => state.updateBackendSecurityCheck);
  const deleteSecurityCheck = useWarRoomStore((state) => state.deleteBackendSecurityCheck);
  const addStorageProfile = useWarRoomStore((state) => state.addBackendStorageProfile);
  const updateStorageProfile = useWarRoomStore((state) => state.updateBackendStorageProfile);
  const deleteStorageProfile = useWarRoomStore((state) => state.deleteBackendStorageProfile);
  const addUsageSnapshot = useWarRoomStore((state) => state.addBackendUsageSnapshot);
  const updateUsageSnapshot = useWarRoomStore((state) => state.updateBackendUsageSnapshot);
  const deleteUsageSnapshot = useWarRoomStore((state) => state.deleteBackendUsageSnapshot);
  const addReliabilitySignal = useWarRoomStore((state) => state.addBackendReliabilitySignal);
  const updateReliabilitySignal = useWarRoomStore((state) => state.updateBackendReliabilitySignal);
  const deleteReliabilitySignal = useWarRoomStore((state) => state.deleteBackendReliabilitySignal);

  const backendNodes = useMemo(() => backendRelevantNodes(nodes), [nodes]);
  const suggestions = useMemo(
    () => inferBackendSuggestions(backendNodes, hostingRequirements, securityChecks, reliabilitySignals),
    [backendNodes, hostingRequirements, reliabilitySignals, securityChecks],
  );
  const virtualCostRows = useMemo(() => toVirtualProviderRows(), []);
  const visibleProviderEstimates = providerEstimates.length ? providerEstimates : virtualCostRows;
  const readiness = useMemo(() => backendReadiness(hostingRequirements), [hostingRequirements]);
  const securityBlockers = useMemo(() => backendSecurityBlockers(securityChecks), [securityChecks]);
  const storageSummary = useMemo(() => backendStorageSummary(storageProfiles), [storageProfiles]);
  const usageSummary = useMemo(() => backendUsageSummary(usageSnapshots), [usageSnapshots]);
  const costSummary = useMemo(() => providerCostSummary(visibleProviderEstimates), [visibleProviderEstimates]);
  const capacity = useMemo(
    () => capacityForecast(storageProfiles, usageSnapshots),
    [storageProfiles, usageSnapshots],
  );
  const backendNotes = notes.filter((note) => note.category === "Backend");
  const backendTasks = tasks.filter((task) => task.category === "Backend");
  const backendDecisions = decisions.filter((decision) =>
    decision.linkedNodeId ? backendNodes.some((node) => node.id === decision.linkedNodeId) : false,
  );
  const recommendedProvider = costSummary.recommendedProvider ?? "Not chosen";

  function acceptSuggestion(suggestion: BackendSuggestion) {
    if (suggestion.kind === "hosting") {
      addHostingRequirement({
        title: suggestion.title,
        notes: suggestion.detail,
        sourceType: suggestion.sourceType,
        status: suggestion.status,
        linkedNodeIds: suggestion.linkedNodeIds,
        requiredForProduction: true,
        environment: "Production",
      });
      return;
    }
    if (suggestion.kind === "security") {
      addSecurityCheck({
        title: suggestion.title,
        control: suggestion.title,
        notes: suggestion.detail,
        sourceType: suggestion.sourceType,
        status: suggestion.status,
        severity: "High",
        linkedNodeIds: suggestion.linkedNodeIds,
        environment: "Production",
      });
      return;
    }
    addReliabilitySignal({
      title: suggestion.title,
      kind: suggestion.title.includes("Backup") ? "Backup" : suggestion.title.includes("Queue") ? "Queue / worker" : "Health checks",
      value: "Needed",
      notes: suggestion.detail,
      sourceType: suggestion.sourceType,
      status: suggestion.status,
      linkedNodeIds: suggestion.linkedNodeIds,
      environment: "Production",
    });
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-3">
      <section className="mb-3 grid grid-cols-6 gap-3 max-2xl:grid-cols-3 max-lg:grid-cols-2 max-sm:grid-cols-1">
        <BackendMetric label="Backend readiness" value={`${readiness.percent}%`} source="Inferred" tone="cyan" />
        <BackendMetric label="Hosting target" value={recommendedProvider} source={costSummary.sourceType} tone="violet" />
        <BackendMetric label="Expected / mo" value={formatCurrency(costSummary.expected)} source={costSummary.sourceType} tone="green" />
        <BackendMetric label="Security blockers" value={securityBlockers.length} source={securityChecks.length ? "Manual" : "Inferred"} tone="amber" />
        <BackendMetric label="Stored data" value={storageSummary.label} source={storageSummary.sourceType} tone="cyan" />
        <BackendMetric label="Current usage" value={usageSummary.label} source={usageSummary.sourceType} tone="violet" />
      </section>

      <div className="mb-3 flex flex-wrap gap-1">
        {backendTabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded border px-3 text-xs",
              activeTab === tab.id
                ? "border-special-300/30 bg-special-300/10 text-special-100"
                : "border-slate-800 bg-board-950/70 text-slate-400 hover:border-slate-600 hover:text-slate-100",
            )}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "overview" && (
        <BackendOverviewTab
          backendNodes={backendNodes}
          notes={backendNotes}
          tasks={backendTasks}
          decisions={backendDecisions}
          hostingRequirements={hostingRequirements}
          securityBlockers={securityBlockers}
          suggestions={suggestions}
          readiness={readiness}
          capacity={capacity}
          onAcceptSuggestion={acceptSuggestion}
        />
      )}
      {activeTab === "requirements" && (
        <BackendRequirementsTab
          requirements={hostingRequirements}
          nodes={backendNodes}
          onAdd={() => addHostingRequirement({ title: "Runtime requirement", group: "Runtime", environment: "Production" })}
          onUpdate={updateHostingRequirement}
          onDelete={deleteHostingRequirement}
        />
      )}
      {activeTab === "costs" && (
        <BackendCostsTab
          estimates={visibleProviderEstimates}
          persistedEstimateIds={new Set(providerEstimates.map((estimate) => estimate.id))}
          onAdd={() => addProviderEstimate({ provider: "Render", costArea: "App compute", expected: 18, low: 8, high: 50, sourceType: "Manual" })}
          onUpdate={(estimate, patch) => {
            if (providerEstimates.some((item) => item.id === estimate.id)) {
              updateProviderEstimate(estimate.id, patch);
            } else {
              addProviderEstimate({ ...estimate, ...patch, sourceType: "Manual" });
            }
          }}
          onDelete={deleteProviderEstimate}
        />
      )}
      {activeTab === "security" && (
        <BackendSecurityTab
          checks={securityChecks}
          nodes={backendNodes}
          onAdd={() => addSecurityCheck({ title: "Authentication", control: "Authentication", severity: "High", status: "Missing" })}
          onUpdate={updateSecurityCheck}
          onDelete={deleteSecurityCheck}
        />
      )}
      {activeTab === "usage" && (
        <BackendDataUsageTab
          profiles={storageProfiles}
          snapshots={usageSnapshots}
          nodes={backendNodes}
          onAddProfile={() => addStorageProfile({ label: "Primary database", kind: "Database", sourceType: "Manual" })}
          onUpdateProfile={updateStorageProfile}
          onDeleteProfile={deleteStorageProfile}
          onAddSnapshot={() => addUsageSnapshot({ kind: "Estimate", sourceType: "Manual" })}
          onUpdateSnapshot={updateUsageSnapshot}
          onDeleteSnapshot={deleteUsageSnapshot}
        />
      )}
      {activeTab === "ops" && (
        <BackendOpsTab
          signals={reliabilitySignals}
          nodes={backendNodes}
          capacity={capacity}
          onAdd={() => addReliabilitySignal({ title: "Health check coverage", kind: "Health checks", value: "Not instrumented" })}
          onUpdate={updateReliabilitySignal}
          onDelete={deleteReliabilitySignal}
        />
      )}
    </div>
  );
}

function BackendOverviewTab({
  backendNodes,
  notes,
  tasks,
  decisions,
  hostingRequirements,
  securityBlockers,
  suggestions,
  readiness,
  capacity,
  onAcceptSuggestion,
}: {
  backendNodes: WarMapNode[];
  notes: Note[];
  tasks: Task[];
  decisions: Decision[];
  hostingRequirements: BackendHostingRequirement[];
  securityBlockers: BackendSecurityCheck[];
  suggestions: BackendSuggestion[];
  readiness: { percent: number; completed: number; total: number };
  capacity: { label: string; sourceType: BackendSourceType; reason: string };
  onAcceptSuggestion: (suggestion: BackendSuggestion) => void;
}) {
  const inventory = ["API", "Auth", "Jobs", "Storage", "Queue", "Cache", "Worker"];
  const environmentRows = backendEnvironments.filter((item) => item !== "All").map((environment) => {
    const scoped = hostingRequirements.filter((item) => item.environment === environment || item.environment === "All");
    const complete = scoped.filter(isBackendComplete).length;
    return { environment, complete, total: scoped.length };
  });

  return (
    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_340px]">
      <section className="space-y-3">
        <DashboardPanel title="Architecture Readiness" icon={<Gauge size={14} />}>
          <div className="grid gap-3 lg:grid-cols-[220px_minmax(0,1fr)]">
            <div className="rounded border border-slate-800 bg-board-950/70 p-3">
              <div className="text-[11px] uppercase text-slate-500">Production checklist</div>
              <div className="mt-2 text-3xl font-semibold text-slate-100">{readiness.percent}%</div>
              <div className="mt-1 text-xs text-slate-500">{readiness.completed} of {readiness.total || 0} complete</div>
              <SourceBadge source="Inferred" className="mt-3" />
            </div>
            <div className="grid gap-2 md:grid-cols-2">
              {inventory.map((item) => {
                const matched = backendNodes.find((node) => nodeMatchesBackendService(node, item));
                return (
                  <div key={item} className="rounded border border-slate-800 bg-board-950/70 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-sm font-medium text-slate-200">{item}</div>
                      <BackendStatusPill status={matched ? "Planned" : "Missing"} />
                    </div>
                    <div className="mt-1 truncate text-xs text-slate-500">{matched?.title ?? "No linked backend node"}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </DashboardPanel>
        <DashboardPanel title="Environment Readiness" icon={<ClipboardCheck size={14} />}>
          <div className="grid gap-2 md:grid-cols-3">
            {environmentRows.map((row) => (
              <div key={row.environment} className="rounded border border-slate-800 bg-board-950/70 p-3">
                <div className="text-sm font-semibold text-slate-200">{row.environment}</div>
                <div className="mt-1 text-xs text-slate-500">{row.total ? `${row.complete}/${row.total} requirements complete` : "No requirements tracked"}</div>
              </div>
            ))}
          </div>
        </DashboardPanel>
        <BackendSuggestionsPanel suggestions={suggestions} onAccept={onAcceptSuggestion} />
      </section>
      <aside className="space-y-3">
        <DashboardPanel title="Open Blockers" icon={<AlertTriangle size={14} />}>
          <ItemList
            empty="No critical or high blockers"
            items={securityBlockers.slice(0, 6).map((item) => ({
              id: item.id,
              title: item.title,
              meta: `${item.severity} / ${item.status}`,
            }))}
          />
        </DashboardPanel>
        <DashboardPanel title="Linked Backend Nodes" icon={<GitBranch size={14} />}>
          <ItemList
            empty="No backend nodes yet"
            items={backendNodes.slice(0, 8).map((node) => ({
              id: node.id,
              title: node.title,
              meta: node.category,
            }))}
          />
        </DashboardPanel>
        <DashboardPanel title="Recent Backend Work" icon={<Clock3 size={14} />}>
          <ItemList
            empty="No backend notes, tasks, or decisions"
            items={[
              ...notes.slice(0, 3).map((note) => ({ id: note.id, title: note.title, meta: `Note / ${formatDate(note.updatedAt)}` })),
              ...tasks.slice(0, 3).map((task) => ({ id: task.id, title: task.title, meta: `${task.priority} / ${task.status}` })),
              ...decisions.slice(0, 2).map((decision) => ({ id: decision.id, title: decision.title, meta: `Decision / ${decision.status}` })),
            ]}
          />
        </DashboardPanel>
        <DashboardPanel title="Capacity Forecast" icon={<RadioTower size={14} />}>
          <div className="rounded border border-slate-800 bg-board-950/70 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-semibold text-slate-100">{capacity.label}</div>
              <SourceBadge source={capacity.sourceType} />
            </div>
            <div className="mt-2 text-xs leading-5 text-slate-500">{capacity.reason}</div>
          </div>
        </DashboardPanel>
      </aside>
    </div>
  );
}

function BackendRequirementsTab({
  requirements,
  nodes,
  onAdd,
  onUpdate,
  onDelete,
}: {
  requirements: BackendHostingRequirement[];
  nodes: WarMapNode[];
  onAdd: () => void;
  onUpdate: (id: string, patch: Partial<BackendHostingRequirement>) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <ControlButton onClick={onAdd} className="h-9 px-3 text-xs"><Plus size={13} /> Requirement</ControlButton>
      </div>
      {!requirements.length ? (
        <EmptyState title="No hosting requirements tracked" body="Add runtime, infrastructure, and deployment constraints before choosing a host." />
      ) : (
        <div className="space-y-2">
          {requirements.map((requirement) => (
            <BackendRequirementRow key={requirement.id} requirement={requirement} nodes={nodes} onUpdate={onUpdate} onDelete={onDelete} />
          ))}
        </div>
      )}
    </div>
  );
}

function BackendRequirementRow({
  requirement,
  nodes,
  onUpdate,
  onDelete,
}: {
  requirement: BackendHostingRequirement;
  nodes: WarMapNode[];
  onUpdate: (id: string, patch: Partial<BackendHostingRequirement>) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <article className="rounded border border-slate-800 bg-board-900/70 p-3">
      <div className="grid gap-2 xl:grid-cols-[1.4fr_140px_130px_120px_110px_auto]">
        <input value={requirement.title} onChange={(event) => onUpdate(requirement.id, { title: event.target.value })} className={fieldClass} />
        <select value={requirement.group} onChange={(event) => onUpdate(requirement.id, { group: event.target.value as BackendRequirementGroup })} className={fieldClass}>
          {backendRequirementGroups.map((item) => <option key={item}>{item}</option>)}
        </select>
        <BackendStatusSelect value={requirement.status} onChange={(status) => onUpdate(requirement.id, { status })} />
        <BackendEnvironmentSelect value={requirement.environment} onChange={(environment) => onUpdate(requirement.id, { environment })} />
        <BackendSourceSelect value={requirement.sourceType} onChange={(sourceType) => onUpdate(requirement.id, { sourceType })} />
        <button onClick={() => onDelete(requirement.id)} className="rounded border border-slate-800 p-2 text-slate-500 hover:border-danger-400/40 hover:text-danger-200" title="Delete requirement">
          <Trash2 size={14} />
        </button>
      </div>
      <div className="mt-2 grid gap-2 xl:grid-cols-[130px_160px_1fr_1.3fr]">
        <label className="inline-flex h-9 items-center gap-2 rounded border border-slate-800 bg-board-950 px-2 text-xs text-slate-400">
          <input type="checkbox" checked={requirement.requiredForProduction} onChange={(event) => onUpdate(requirement.id, { requiredForProduction: event.target.checked })} />
          Prod required
        </label>
        <input value={requirement.owner} onChange={(event) => onUpdate(requirement.id, { owner: event.target.value })} placeholder="Owner" className={fieldClass} />
        <BackendNodeSelect nodes={nodes} linkedNodeIds={requirement.linkedNodeIds} onChange={(linkedNodeIds) => onUpdate(requirement.id, { linkedNodeIds })} />
        <input value={requirement.evidenceUrl ?? ""} onChange={(event) => onUpdate(requirement.id, { evidenceUrl: event.target.value || undefined })} placeholder="Evidence URL" className={fieldClass} />
      </div>
      <textarea value={requirement.notes} onChange={(event) => onUpdate(requirement.id, { notes: event.target.value })} placeholder="Evidence or note" rows={2} className={cn(fieldClass, "mt-2 h-auto resize-none py-2")} />
    </article>
  );
}

function BackendCostsTab({
  estimates,
  persistedEstimateIds,
  onAdd,
  onUpdate,
  onDelete,
}: {
  estimates: BackendProviderEstimate[];
  persistedEstimateIds: Set<string>;
  onAdd: () => void;
  onUpdate: (estimate: BackendProviderEstimate, patch: Partial<BackendProviderEstimate>) => void;
  onDelete: (id: string) => void;
}) {
  const summaries = providerCostSummary(estimates);
  const rowsByProvider = backendCostProviders.map((provider) => ({
    provider,
    rows: estimates.filter((estimate) => estimate.provider === provider),
    total: providerTotal(estimates, provider),
  }));

  return (
    <div className="space-y-3">
      <section className="grid grid-cols-3 gap-3 max-md:grid-cols-1">
        <BackendMetric label="Low / mo" value={formatCurrency(summaries.low)} source={summaries.sourceType} tone="green" />
        <BackendMetric label="Expected / mo" value={formatCurrency(summaries.expected)} source={summaries.sourceType} tone="cyan" />
        <BackendMetric label="High / mo" value={formatCurrency(summaries.high)} source={summaries.sourceType} tone="amber" />
      </section>
      <div className="flex justify-end">
        <ControlButton onClick={onAdd} className="h-9 px-3 text-xs"><Plus size={13} /> Cost row</ControlButton>
      </div>
      <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className="space-y-3">
          {rowsByProvider.map(({ provider, rows, total }) => (
            <DashboardPanel key={provider} title={provider} icon={<DollarSign size={14} />}>
              <div className="mb-3 grid grid-cols-3 gap-2">
                <SmallStat label="Low" value={formatCurrency(total.low)} />
                <SmallStat label="Expected" value={formatCurrency(total.expected)} />
                <SmallStat label="High" value={formatCurrency(total.high)} />
              </div>
              <div className="space-y-2">
                {rows.map((estimate) => (
                  <BackendCostRow
                    key={estimate.id}
                    estimate={estimate}
                    persisted={persistedEstimateIds.has(estimate.id)}
                    onUpdate={onUpdate}
                    onDelete={onDelete}
                  />
                ))}
              </div>
            </DashboardPanel>
          ))}
        </section>
        <aside className="space-y-3">
          <DashboardPanel title="Recommendation" icon={<Lightbulb size={14} />}>
            <div className="rounded border border-special-300/20 bg-special-300/10 p-3">
              <div className="text-sm font-semibold text-special-100">{summaries.recommendedProvider ?? "Not chosen"}</div>
              <div className="mt-2 text-xs leading-5 text-special-100/70">{summaries.recommendationReason || "Choose a provider once assumptions and deployment needs are clear."}</div>
              <SourceBadge source={summaries.sourceType} className="mt-3" />
            </div>
          </DashboardPanel>
          <DashboardPanel title="Assumptions" icon={<FileSearch size={14} />}>
            <ItemList
              empty="No assumptions"
              items={estimates.slice(0, 8).map((estimate) => ({
                id: estimate.id,
                title: `${estimate.provider}: ${estimate.costArea}`,
                meta: estimate.assumptions || "No assumption text",
              }))}
            />
          </DashboardPanel>
        </aside>
      </div>
    </div>
  );
}

function BackendCostRow({
  estimate,
  persisted,
  onUpdate,
  onDelete,
}: {
  estimate: BackendProviderEstimate;
  persisted: boolean;
  onUpdate: (estimate: BackendProviderEstimate, patch: Partial<BackendProviderEstimate>) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="rounded border border-slate-800 bg-board-950/70 p-2">
      <div className="grid gap-2 md:grid-cols-[170px_90px_90px_90px_auto]">
        <select value={estimate.costArea} onChange={(event) => onUpdate(estimate, { costArea: event.target.value as BackendCostArea })} className={fieldClass}>
          {backendCostAreas.map((area) => <option key={area}>{area}</option>)}
        </select>
        <CostInput label="Low" value={estimate.low} onChange={(low) => onUpdate(estimate, { low })} />
        <CostInput label="Expected" value={estimate.expected} onChange={(expected) => onUpdate(estimate, { expected })} />
        <CostInput label="High" value={estimate.high} onChange={(high) => onUpdate(estimate, { high })} />
        {persisted ? (
          <button onClick={() => onDelete(estimate.id)} className="h-9 self-end rounded border border-slate-800 p-2 text-slate-500 hover:border-danger-400/40 hover:text-danger-200" title="Delete cost row">
            <Trash2 size={14} />
          </button>
        ) : (
          <SourceBadge source="Inferred" className="self-end" />
        )}
      </div>
      <input value={estimate.assumptions} onChange={(event) => onUpdate(estimate, { assumptions: event.target.value })} placeholder="Assumption" className={cn(fieldClass, "mt-2 w-full")} />
    </div>
  );
}

function BackendSecurityTab({
  checks,
  nodes,
  onAdd,
  onUpdate,
  onDelete,
}: {
  checks: BackendSecurityCheck[];
  nodes: WarMapNode[];
  onAdd: () => void;
  onUpdate: (id: string, patch: Partial<BackendSecurityCheck>) => void;
  onDelete: (id: string) => void;
}) {
  const counts = securitySeverityCounts(checks);
  const missingCore = securityControls.filter((control) => !checks.some((check) => check.control === control || check.title === control));

  return (
    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_340px]">
      <section className="space-y-3">
        {checks.length === 0 && (
          <div className="rounded border border-warning-300/20 bg-warning-300/10 px-3 py-2 text-xs text-warning-100">
            Missing instrumentation: no real auth, logging, deployment, or security evidence is tracked yet.
          </div>
        )}
        <div className="flex justify-end">
          <ControlButton onClick={onAdd} className="h-9 px-3 text-xs"><Plus size={13} /> Security check</ControlButton>
        </div>
        {!checks.length ? (
          <EmptyState title="No backend security checks" body="Track controls as missing, partial, implemented, or verified with evidence." />
        ) : (
          <div className="space-y-2">
            {checks.map((check) => (
              <BackendSecurityRow key={check.id} check={check} nodes={nodes} onUpdate={onUpdate} onDelete={onDelete} />
            ))}
          </div>
        )}
      </section>
      <aside className="space-y-3">
        <DashboardPanel title="Severity Counts" icon={<AlertTriangle size={14} />}>
          <div className="grid gap-2">
            {backendSeverities.map((severity) => (
              <SmallStat key={severity} label={severity} value={`${counts[severity] ?? 0}`} />
            ))}
          </div>
        </DashboardPanel>
        <DashboardPanel title="Missing Controls" icon={<LockKeyhole size={14} />}>
          <ItemList
            empty="Core controls are represented"
            items={missingCore.map((control) => ({ id: control, title: control, meta: "Missing" }))}
          />
        </DashboardPanel>
        <DashboardPanel title="Security Logging" icon={<FileSearch size={14} />}>
          <ItemList
            empty="Logging coverage tracked"
            items={securityLoggingControls.map((control) => ({
              id: control,
              title: control,
              meta: checks.some((check) => check.loggingCoverage && check.notes.toLowerCase().includes(control.toLowerCase().split(" ")[0])) ? "Covered" : "Needs evidence",
            }))}
          />
          <div className="mt-2 rounded border border-slate-800 bg-board-950/70 p-2 text-xs leading-5 text-slate-500">
            Log coverage must exclude secrets, tokens, and sensitive personal data.
          </div>
        </DashboardPanel>
      </aside>
    </div>
  );
}

function BackendSecurityRow({
  check,
  nodes,
  onUpdate,
  onDelete,
}: {
  check: BackendSecurityCheck;
  nodes: WarMapNode[];
  onUpdate: (id: string, patch: Partial<BackendSecurityCheck>) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <article className="rounded border border-slate-800 bg-board-900/70 p-3">
      <div className="grid gap-2 xl:grid-cols-[1.2fr_160px_120px_130px_110px_auto]">
        <input value={check.title} onChange={(event) => onUpdate(check.id, { title: event.target.value })} className={fieldClass} />
        <input value={check.control} onChange={(event) => onUpdate(check.id, { control: event.target.value })} className={fieldClass} />
        <select value={check.severity} onChange={(event) => onUpdate(check.id, { severity: event.target.value as BackendSeverity })} className={fieldClass}>
          {backendSeverities.map((item) => <option key={item}>{item}</option>)}
        </select>
        <BackendStatusSelect value={check.status} onChange={(status) => onUpdate(check.id, { status })} />
        <BackendSourceSelect value={check.sourceType} onChange={(sourceType) => onUpdate(check.id, { sourceType })} />
        <button onClick={() => onDelete(check.id)} className="rounded border border-slate-800 p-2 text-slate-500 hover:border-danger-400/40 hover:text-danger-200" title="Delete security check">
          <Trash2 size={14} />
        </button>
      </div>
      <div className="mt-2 grid gap-2 xl:grid-cols-[140px_1fr_1fr]">
        <label className="inline-flex h-9 items-center gap-2 rounded border border-slate-800 bg-board-950 px-2 text-xs text-slate-400">
          <input type="checkbox" checked={check.loggingCoverage} onChange={(event) => onUpdate(check.id, { loggingCoverage: event.target.checked })} />
          Logs covered
        </label>
        <BackendNodeSelect nodes={nodes} linkedNodeIds={check.linkedNodeIds} onChange={(linkedNodeIds) => onUpdate(check.id, { linkedNodeIds })} />
        <input value={check.evidenceUrl ?? ""} onChange={(event) => onUpdate(check.id, { evidenceUrl: event.target.value || undefined })} placeholder="Evidence URL" className={fieldClass} />
      </div>
      <textarea value={check.notes} onChange={(event) => onUpdate(check.id, { notes: event.target.value })} placeholder="Finding, evidence, or review date" rows={2} className={cn(fieldClass, "mt-2 h-auto resize-none py-2")} />
    </article>
  );
}

function BackendDataUsageTab({
  profiles,
  snapshots,
  nodes,
  onAddProfile,
  onUpdateProfile,
  onDeleteProfile,
  onAddSnapshot,
  onUpdateSnapshot,
  onDeleteSnapshot,
}: {
  profiles: BackendStorageProfile[];
  snapshots: BackendUsageSnapshot[];
  nodes: WarMapNode[];
  onAddProfile: () => void;
  onUpdateProfile: (id: string, patch: Partial<BackendStorageProfile>) => void;
  onDeleteProfile: (id: string) => void;
  onAddSnapshot: () => void;
  onUpdateSnapshot: (id: string, patch: Partial<BackendUsageSnapshot>) => void;
  onDeleteSnapshot: (id: string) => void;
}) {
  return (
    <div className="grid gap-3 xl:grid-cols-2">
      <DashboardPanel title="Data Footprint" icon={<HardDrive size={14} />} actionLabel="Profile" onAction={onAddProfile}>
        {!profiles.length ? (
          <EmptyState title="No storage profiles" body="Show planning estimates or live storage values once instrumentation exists." />
        ) : (
          <div className="space-y-2">
            {profiles.map((profile) => (
              <BackendStorageRow key={profile.id} profile={profile} nodes={nodes} onUpdate={onUpdateProfile} onDelete={onDeleteProfile} />
            ))}
          </div>
        )}
      </DashboardPanel>
      <DashboardPanel title="Usage Snapshots" icon={<Table2 size={14} />} actionLabel="Snapshot" onAction={onAddSnapshot}>
        {!snapshots.length ? (
          <EmptyState title="Usage not instrumented" body="Show planning estimates and required instrumentation instead of pretending usage is zero." />
        ) : (
          <div className="space-y-2">
            {snapshots.map((snapshot) => (
              <BackendUsageRow key={snapshot.id} snapshot={snapshot} nodes={nodes} onUpdate={onUpdateSnapshot} onDelete={onDeleteSnapshot} />
            ))}
          </div>
        )}
      </DashboardPanel>
    </div>
  );
}

function BackendStorageRow({
  profile,
  nodes,
  onUpdate,
  onDelete,
}: {
  profile: BackendStorageProfile;
  nodes: WarMapNode[];
  onUpdate: (id: string, patch: Partial<BackendStorageProfile>) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <article className="rounded border border-slate-800 bg-board-950/70 p-2">
      <div className="grid gap-2 md:grid-cols-[1fr_140px_90px_90px_auto]">
        <input value={profile.label} onChange={(event) => onUpdate(profile.id, { label: event.target.value })} className={fieldClass} />
        <select value={profile.kind} onChange={(event) => onUpdate(profile.id, { kind: event.target.value as BackendStorageKind })} className={fieldClass}>
          {backendStorageKinds.map((item) => <option key={item}>{item}</option>)}
        </select>
        <CostInput label="GB" value={profile.sizeGb ?? 0} onChange={(sizeGb) => onUpdate(profile.id, { sizeGb })} />
        <CostInput label="GB/day" value={profile.dailyGrowthGb ?? 0} onChange={(dailyGrowthGb) => onUpdate(profile.id, { dailyGrowthGb })} />
        <button onClick={() => onDelete(profile.id)} className="h-9 self-end rounded border border-slate-800 p-2 text-slate-500 hover:border-danger-400/40 hover:text-danger-200" title="Delete storage profile">
          <Trash2 size={14} />
        </button>
      </div>
      <div className="mt-2 grid gap-2 md:grid-cols-[110px_1fr]">
        <BackendSourceSelect value={profile.sourceType} onChange={(sourceType) => onUpdate(profile.id, { sourceType })} />
        <BackendNodeSelect nodes={nodes} linkedNodeIds={profile.linkedNodeIds} onChange={(linkedNodeIds) => onUpdate(profile.id, { linkedNodeIds })} />
      </div>
    </article>
  );
}

function BackendUsageRow({
  snapshot,
  nodes,
  onUpdate,
  onDelete,
}: {
  snapshot: BackendUsageSnapshot;
  nodes: WarMapNode[];
  onUpdate: (id: string, patch: Partial<BackendUsageSnapshot>) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <article className="rounded border border-slate-800 bg-board-950/70 p-2">
      <div className="grid gap-2 md:grid-cols-[120px_110px_90px_90px_90px_auto]">
        <select value={snapshot.kind} onChange={(event) => onUpdate(snapshot.id, { kind: event.target.value as BackendUsageSnapshotKind })} className={fieldClass}>
          {backendUsageSnapshotKinds.map((item) => <option key={item}>{item}</option>)}
        </select>
        <BackendSourceSelect value={snapshot.sourceType} onChange={(sourceType) => onUpdate(snapshot.id, { sourceType })} />
        <CostInput label="RPM" value={snapshot.requestsPerMinute ?? 0} onChange={(requestsPerMinute) => onUpdate(snapshot.id, { requestsPerMinute })} />
        <CostInput label="Users" value={snapshot.activeUsers ?? 0} onChange={(activeUsers) => onUpdate(snapshot.id, { activeUsers })} />
        <CostInput label="Errors %" value={snapshot.apiErrorRate ?? 0} onChange={(apiErrorRate) => onUpdate(snapshot.id, { apiErrorRate })} />
        <button onClick={() => onDelete(snapshot.id)} className="h-9 self-end rounded border border-slate-800 p-2 text-slate-500 hover:border-danger-400/40 hover:text-danger-200" title="Delete usage snapshot">
          <Trash2 size={14} />
        </button>
      </div>
      <div className="mt-2 grid gap-2 md:grid-cols-[90px_90px_90px_1fr]">
        <CostInput label="Jobs" value={snapshot.jobRuns ?? 0} onChange={(jobRuns) => onUpdate(snapshot.id, { jobRuns })} />
        <CostInput label="Queue" value={snapshot.queueDepth ?? 0} onChange={(queueDepth) => onUpdate(snapshot.id, { queueDepth })} />
        <CostInput label="P95 ms" value={snapshot.latencyP95Ms ?? 0} onChange={(latencyP95Ms) => onUpdate(snapshot.id, { latencyP95Ms })} />
        <BackendNodeSelect nodes={nodes} linkedNodeIds={snapshot.linkedNodeIds} onChange={(linkedNodeIds) => onUpdate(snapshot.id, { linkedNodeIds })} />
      </div>
    </article>
  );
}

function BackendOpsTab({
  signals,
  nodes,
  capacity,
  onAdd,
  onUpdate,
  onDelete,
}: {
  signals: BackendReliabilitySignal[];
  nodes: WarMapNode[];
  capacity: { label: string; sourceType: BackendSourceType; reason: string };
  onAdd: () => void;
  onUpdate: (id: string, patch: Partial<BackendReliabilitySignal>) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_320px]">
      <section className="space-y-3">
        <div className="flex justify-end">
          <ControlButton onClick={onAdd} className="h-9 px-3 text-xs"><Plus size={13} /> Signal</ControlButton>
        </div>
        {!signals.length ? (
          <EmptyState title="Ops not instrumented" body="Track health checks, releases, rollback, dependencies, backups, and incidents here." />
        ) : (
          <div className="space-y-2">
            {signals.map((signal) => (
              <BackendReliabilityRow key={signal.id} signal={signal} nodes={nodes} onUpdate={onUpdate} onDelete={onDelete} />
            ))}
          </div>
        )}
      </section>
      <aside className="space-y-3">
        <DashboardPanel title="Capacity Forecast" icon={<RadioTower size={14} />}>
          <div className="rounded border border-slate-800 bg-board-950/70 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-semibold text-slate-100">{capacity.label}</div>
              <SourceBadge source={capacity.sourceType} />
            </div>
            <div className="mt-2 text-xs leading-5 text-slate-500">{capacity.reason}</div>
          </div>
        </DashboardPanel>
        <DashboardPanel title="Expected Signals" icon={<HeartPulse size={14} />}>
          <ItemList
            empty="All signals tracked"
            items={backendReliabilityKinds.map((kind) => ({
              id: kind,
              title: kind,
              meta: signals.some((signal) => signal.kind === kind) ? "Tracked" : "Missing",
            }))}
          />
        </DashboardPanel>
      </aside>
    </div>
  );
}

function BackendReliabilityRow({
  signal,
  nodes,
  onUpdate,
  onDelete,
}: {
  signal: BackendReliabilitySignal;
  nodes: WarMapNode[];
  onUpdate: (id: string, patch: Partial<BackendReliabilitySignal>) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <article className="rounded border border-slate-800 bg-board-900/70 p-3">
      <div className="grid gap-2 xl:grid-cols-[1fr_150px_130px_110px_auto]">
        <input value={signal.title} onChange={(event) => onUpdate(signal.id, { title: event.target.value })} className={fieldClass} />
        <select value={signal.kind} onChange={(event) => onUpdate(signal.id, { kind: event.target.value as BackendReliabilityKind })} className={fieldClass}>
          {backendReliabilityKinds.map((item) => <option key={item}>{item}</option>)}
        </select>
        <BackendStatusSelect value={signal.status} onChange={(status) => onUpdate(signal.id, { status })} />
        <BackendSourceSelect value={signal.sourceType} onChange={(sourceType) => onUpdate(signal.id, { sourceType })} />
        <button onClick={() => onDelete(signal.id)} className="rounded border border-slate-800 p-2 text-slate-500 hover:border-danger-400/40 hover:text-danger-200" title="Delete reliability signal">
          <Trash2 size={14} />
        </button>
      </div>
      <div className="mt-2 grid gap-2 md:grid-cols-[180px_1fr_1fr]">
        <input value={signal.value} onChange={(event) => onUpdate(signal.id, { value: event.target.value })} placeholder="Value" className={fieldClass} />
        <BackendNodeSelect nodes={nodes} linkedNodeIds={signal.linkedNodeIds} onChange={(linkedNodeIds) => onUpdate(signal.id, { linkedNodeIds })} />
        <input value={signal.evidenceUrl ?? ""} onChange={(event) => onUpdate(signal.id, { evidenceUrl: event.target.value || undefined })} placeholder="Evidence URL" className={fieldClass} />
      </div>
      <textarea value={signal.notes} onChange={(event) => onUpdate(signal.id, { notes: event.target.value })} placeholder="Release context, dependency state, restore test, or incident detail" rows={2} className={cn(fieldClass, "mt-2 h-auto resize-none py-2")} />
    </article>
  );
}

function BackendSuggestionsPanel({ suggestions, onAccept }: { suggestions: BackendSuggestion[]; onAccept: (suggestion: BackendSuggestion) => void }) {
  return (
    <DashboardPanel title="WarMap Backend Suggestions" icon={<Wand2 size={14} />}>
      {!suggestions.length ? (
        <EmptyState title="No backend suggestions" body="Backend nodes will surface operational requirements here." />
      ) : (
        <div className="grid gap-2 md:grid-cols-2">
          {suggestions.map((suggestion) => (
            <article key={suggestion.id} className="rounded border border-slate-800 bg-board-950/70 p-3">
              <div className="mb-2 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-slate-100">{suggestion.title}</div>
                  <div className="mt-1 text-[10px] uppercase text-slate-600">{suggestion.kind}</div>
                </div>
                <ControlButton onClick={() => onAccept(suggestion)} className="h-8 px-2 text-xs"><Plus size={12} /> Add</ControlButton>
              </div>
              <p className="text-xs leading-5 text-slate-500">{suggestion.detail}</p>
              <SourceBadge source={suggestion.sourceType} className="mt-2" />
            </article>
          ))}
        </div>
      )}
    </DashboardPanel>
  );
}

function BackendMetric({
  label,
  value,
  source,
  tone,
}: {
  label: string;
  value: string | number;
  source: BackendSourceType;
  tone: "cyan" | "green" | "amber" | "violet";
}) {
  return (
    <div className={cn("rounded border p-3", backendToneClass(tone))}>
      <div className="flex items-center justify-between gap-2">
        <div className="text-[11px] uppercase opacity-70">{label}</div>
        <SourceBadge source={source} />
      </div>
      <div className="mt-1 truncate text-2xl font-semibold">{value}</div>
    </div>
  );
}

function FrontendMetric({
  label,
  value,
  source,
  tone,
}: {
  label: string;
  value: string | number;
  source: FrontendSourceType;
  tone: "cyan" | "green" | "amber" | "violet";
}) {
  return (
    <div className={cn("rounded border p-3", backendToneClass(tone))}>
      <div className="flex items-center justify-between gap-2">
        <div className="text-[11px] uppercase opacity-70">{label}</div>
        <SourceBadge source={source} />
      </div>
      <div className="mt-1 truncate text-2xl font-semibold">{value}</div>
    </div>
  );
}

function SmallStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded border border-slate-800 bg-board-950/70 p-2">
      <div className="text-[10px] uppercase text-slate-600">{label}</div>
      <div className="mt-1 truncate text-sm font-semibold text-slate-200">{value}</div>
    </div>
  );
}

function SourceBadge({ source, className }: { source: BackendSourceType | FrontendSourceType | ApiSourceType; className?: string }) {
  const classForSource = {
    Manual: "border-accent-300/20 bg-accent-300/10 text-accent-100",
    Inferred: "border-special-300/20 bg-special-300/10 text-special-100",
    Live: "border-success-300/20 bg-success-300/10 text-success-100",
    "Linked note": "border-accent-300/20 bg-accent-300/10 text-accent-100",
    "Linked decision": "border-warning-300/20 bg-warning-300/10 text-warning-100",
    "AI-generated": "border-special-300/20 bg-special-300/10 text-special-100",
    "WarMap signal": "border-special-300/20 bg-special-300/10 text-special-100",
    "AI suggestion": "border-special-300/20 bg-special-300/10 text-special-100",
    Research: "border-warning-300/20 bg-warning-300/10 text-warning-100",
  }[source] ?? "border-slate-600 bg-slate-800 text-slate-200";
  return <span className={cn("inline-flex h-6 items-center rounded border px-2 text-[10px] uppercase", classForSource, className)}>{source.toLowerCase()}</span>;
}

function BackendStatusPill({ status }: { status: BackendStatus }) {
  const className = {
    Missing: "border-danger-300/20 bg-danger-300/10 text-danger-100",
    Planned: "border-accent-300/20 bg-accent-300/10 text-accent-100",
    Partial: "border-warning-300/20 bg-warning-300/10 text-warning-100",
    Implemented: "border-success-300/20 bg-success-300/10 text-success-100",
    Verified: "border-success-300/30 bg-success-300/15 text-success-50",
    Blocked: "border-danger-300/20 bg-danger-300/10 text-danger-100",
  }[status];
  return <span className={cn("rounded border px-2 py-1 text-[11px]", className)}>{status}</span>;
}

function FrontendStatusPill({ status }: { status: FrontendStatus }) {
  return <BackendStatusPill status={status} />;
}

function FrontendStatusSelect({ value, onChange }: { value: FrontendStatus; onChange: (value: FrontendStatus) => void }) {
  return (
    <select value={value} onChange={(event) => onChange(event.target.value as FrontendStatus)} className={fieldClass}>
      {frontendStatuses.map((item) => <option key={item}>{item}</option>)}
    </select>
  );
}

function FrontendSourceSelect({ value, onChange }: { value: FrontendSourceType; onChange: (value: FrontendSourceType) => void }) {
  return (
    <select value={value} onChange={(event) => onChange(event.target.value as FrontendSourceType)} className={fieldClass}>
      {frontendSourceTypes.map((item) => <option key={item}>{item}</option>)}
    </select>
  );
}

function BackendStatusSelect({ value, onChange }: { value: BackendStatus; onChange: (value: BackendStatus) => void }) {
  return (
    <select value={value} onChange={(event) => onChange(event.target.value as BackendStatus)} className={fieldClass}>
      {backendStatuses.map((item) => <option key={item}>{item}</option>)}
    </select>
  );
}

function BackendSourceSelect({ value, onChange }: { value: BackendSourceType; onChange: (value: BackendSourceType) => void }) {
  return (
    <select value={value} onChange={(event) => onChange(event.target.value as BackendSourceType)} className={fieldClass}>
      {backendSourceTypes.map((item) => <option key={item}>{item}</option>)}
    </select>
  );
}

function BackendEnvironmentSelect({ value, onChange }: { value?: BackendEnvironment; onChange: (value: BackendEnvironment) => void }) {
  return (
    <select value={value ?? "Production"} onChange={(event) => onChange(event.target.value as BackendEnvironment)} className={fieldClass}>
      {backendEnvironments.map((item) => <option key={item}>{item}</option>)}
    </select>
  );
}

function BackendNodeSelect({
  nodes,
  linkedNodeIds,
  onChange,
}: {
  nodes: WarMapNode[];
  linkedNodeIds: string[];
  onChange: (value: string[]) => void;
}) {
  return (
    <select
      value={linkedNodeIds[0] ?? ""}
      onChange={(event) => onChange(event.target.value ? [event.target.value] : [])}
      className={fieldClass}
    >
      <option value="">No linked node</option>
      {nodes.map((node) => <option key={node.id} value={node.id}>{node.title}</option>)}
    </select>
  );
}

function FrontendNodeSelect({
  nodes,
  linkedNodeIds,
  onChange,
  className,
}: {
  nodes: WarMapNode[];
  linkedNodeIds: string[];
  onChange: (value: string[]) => void;
  className?: string;
}) {
  return (
    <select
      value={linkedNodeIds[0] ?? ""}
      onChange={(event) => onChange(event.target.value ? [event.target.value] : [])}
      className={cn(fieldClass, className)}
    >
      <option value="">Linked frontend node</option>
      {nodes.map((node) => <option key={node.id} value={node.id}>{node.title}</option>)}
    </select>
  );
}

function IdMultiSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string[];
  options: { id: string; title: string }[];
  onChange: (value: string[]) => void;
}) {
  return (
    <select
      value={value[0] ?? ""}
      onChange={(event) => onChange(event.target.value ? [event.target.value] : [])}
      className={fieldClass}
    >
      <option value="">{label}</option>
      {options.map((option) => <option key={option.id} value={option.id}>{option.title}</option>)}
    </select>
  );
}

function DeleteButton({ title, onClick }: { title: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="h-9 rounded border border-slate-800 p-2 text-slate-500 hover:border-danger-400/40 hover:text-danger-200" title={title}>
      <Trash2 size={14} />
    </button>
  );
}

function backendToneClass(tone: "cyan" | "green" | "amber" | "violet") {
  return {
    cyan: "border-accent-400/20 bg-accent-400/10 text-accent-100",
    green: "border-success-400/20 bg-success-400/10 text-success-100",
    amber: "border-warning-300/20 bg-warning-300/10 text-warning-100",
    violet: "border-special-300/20 bg-special-300/10 text-special-100",
  }[tone];
}

function noteMatchesDashboardCategory(note: Note, category: NoteCategory) {
  if (category === "Frontend") {
    return note.category === "Frontend" || note.category === "Design Notes";
  }
  return note.category === category;
}

function frontendRelevantNodes(nodes: WarMapNode[]) {
  return nodes.filter((node) => {
    const text = `${node.id} ${node.title} ${node.description} ${node.category} ${node.comments}`.toLowerCase();
    return (
      node.id === "node_frontend" ||
      node.id === "node_design" ||
      node.id.startsWith("fe_") ||
      node.targetCategory === "Frontend" ||
      text.includes("frontend") ||
      text.includes("design") ||
      text.includes("screen") ||
      text.includes("ui") ||
      text.includes("component") ||
      text.includes("state")
    );
  });
}

function isFrontendComplete(item: { status: FrontendStatus }) {
  return item.status === "Implemented" || item.status === "Verified";
}

function frontendReadiness(
  screens: FrontendScreen[],
  components: FrontendComponent[],
  states: FrontendStateDefinition[],
  visualItems: FrontendVisualSystemItem[],
  a11yChecks: FrontendAccessibilityCheck[],
  performanceSignals: FrontendPerformanceSignal[],
) {
  const checks = [
    screens.length > 0,
    screens.some(isFrontendComplete),
    components.length > 0,
    components.some((component) => isFrontendComplete({ status: component.maturity })),
    states.length >= 3,
    coreVisualSystemKinds.every((kind) => visualItems.some((item) => item.kind === kind)),
    a11yChecks.length > 0 && a11yChecks.every((check) => check.status !== "Missing" && check.status !== "Blocked"),
    performanceSignals.length > 0,
  ];
  const completed = checks.filter(Boolean).length;
  return { percent: Math.round((completed / checks.length) * 100), completed, total: checks.length };
}

function stateCoverageSummary(screens: FrontendScreen[], states: FrontendStateDefinition[]) {
  if (!screens.length) {
    const represented = frontendStateKinds.filter((kind) => states.some((state) => state.kind === kind)).length;
    return { percent: Math.round((represented / frontendStateKinds.length) * 100) };
  }
  const covered = screens.filter((screen) => screen.stateIds.length || states.some((state) => state.screenId === screen.id)).length;
  return { percent: Math.round((covered / screens.length) * 100) };
}

function visualSystemSummary(items: FrontendVisualSystemItem[]) {
  const covered = coreVisualSystemKinds.filter((kind) => items.some((item) => item.kind === kind)).length;
  if (!items.length) return { label: "Missing", sourceType: "Inferred" as FrontendSourceType };
  if (covered === coreVisualSystemKinds.length) return { label: "Covered", sourceType: "Manual" as FrontendSourceType };
  return { label: `${covered}/${coreVisualSystemKinds.length}`, sourceType: "Manual" as FrontendSourceType };
}

function inferFrontendSuggestions(
  nodes: WarMapNode[],
  screens: FrontendScreen[],
  states: FrontendStateDefinition[],
  visualItems: FrontendVisualSystemItem[],
  a11yChecks: FrontendAccessibilityCheck[],
  performanceSignals: FrontendPerformanceSignal[],
): FrontendSuggestion[] {
  const suggestions: FrontendSuggestion[] = [];
  const add = (suggestion: FrontendSuggestion) => {
    if (!suggestions.some((item) => item.id === suggestion.id)) suggestions.push(suggestion);
  };
  nodes.filter((node) => !screens.some((screen) => screen.linkedNodeIds.includes(node.id))).slice(0, 4).forEach((node) => {
    add({
      id: `frontend_screen_${node.id}`,
      kind: "screen",
      title: node.title,
      detail: node.description || "WarMap frontend/design node needs a screen or surface definition.",
      status: "Missing",
      sourceType: "Inferred",
      linkedNodeIds: [node.id],
    });
  });
  if (!states.length) {
    add({ id: "frontend_state_coverage", kind: "state", title: "Core UI state coverage", detail: "Loading, empty, error, success, blocked, permission-limited, destructive, and edge states should be explicit.", status: "Missing", sourceType: "Inferred", linkedNodeIds: nodes.slice(0, 1).map((node) => node.id) });
  }
  coreVisualSystemKinds.filter((kind) => !visualItems.some((item) => item.kind === kind)).slice(0, 3).forEach((kind) => {
    add({ id: `frontend_visual_${kind}`, kind: "visual", title: `${kind} guidance`, detail: "Design-system context belongs inside Frontend, not a separate notebook silo.", status: "Missing", sourceType: "Inferred", linkedNodeIds: [] });
  });
  if (!a11yChecks.length) {
    add({ id: "frontend_a11y_patterns", kind: "accessibility", title: "ARIA pattern readiness", detail: "Tabs, toolbars, tree-like navigation, grids, panels, and resizable regions need accessibility checks.", status: "Missing", sourceType: "Inferred", linkedNodeIds: [] });
  }
  if (!performanceSignals.length) {
    add({ id: "frontend_perf_budget", kind: "performance", title: "Core Web Vitals budget", detail: "Track LCP, INP, CLS, and whether values are assumed, local, or telemetry-backed.", status: "Missing", sourceType: "Inferred", linkedNodeIds: [] });
  }
  return suggestions;
}

function virtualScreenFromNode(node: WarMapNode): FrontendScreen {
  const timestamp = nowIso();
  return {
    id: `virtual_${node.id}`,
    name: node.title,
    route: "",
    purpose: node.description,
    status: "Missing",
    sourceType: "Inferred",
    lastUpdatedAt: timestamp,
    linkedNodeIds: [node.id],
    linkedNoteIds: [],
    linkedTaskIds: [],
    linkedDecisionIds: [],
    notes: "",
    flowIds: [],
    componentIds: [],
    stateIds: [],
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

function backendRelevantNodes(nodes: WarMapNode[]) {
  return nodes.filter((node) => {
    const text = `${node.id} ${node.title} ${node.description} ${node.category}`.toLowerCase();
    return node.id === "node_backend" || node.id.startsWith("be_") || node.targetCategory === "Backend" || text.includes("backend");
  });
}

function isBackendComplete(item: { status: BackendStatus }) {
  return item.status === "Implemented" || item.status === "Verified";
}

function backendReadiness(requirements: BackendHostingRequirement[]) {
  const productionRequired = requirements.filter((requirement) => requirement.requiredForProduction);
  if (!productionRequired.length) return { percent: 0, completed: 0, total: 0 };
  const completed = productionRequired.filter(isBackendComplete).length;
  return {
    percent: Math.round((completed / productionRequired.length) * 100),
    completed,
    total: productionRequired.length,
  };
}

function backendSecurityBlockers(checks: BackendSecurityCheck[]) {
  return checks.filter(
    (check) =>
      (check.severity === "Critical" || check.severity === "High") &&
      (check.status === "Missing" || check.status === "Partial" || check.status === "Blocked"),
  );
}

function backendStorageSummary(profiles: BackendStorageProfile[]) {
  const measured = profiles.filter((profile) => profile.sizeGb !== undefined && (profile.sourceType === "Manual" || profile.sourceType === "Live"));
  if (!measured.length) return { label: "Not instrumented", sourceType: "Inferred" as BackendSourceType };
  const total = measured.reduce((sum, profile) => sum + (profile.sizeGb ?? 0), 0);
  const live = measured.some((profile) => profile.sourceType === "Live");
  return { label: `${formatStorageGb(total)}`, sourceType: live ? "Live" as BackendSourceType : "Manual" as BackendSourceType };
}

function backendUsageSummary(snapshots: BackendUsageSnapshot[]) {
  const latestLive = [...snapshots]
    .filter((snapshot) => snapshot.sourceType === "Live")
    .sort((a, b) => Date.parse(b.lastUpdatedAt) - Date.parse(a.lastUpdatedAt))[0];
  if (latestLive) return { label: `${latestLive.requestsPerMinute ?? "Live"} rpm`, sourceType: "Live" as BackendSourceType };
  const latestEstimate = [...snapshots]
    .sort((a, b) => Date.parse(b.lastUpdatedAt) - Date.parse(a.lastUpdatedAt))[0];
  if (latestEstimate) return { label: "Planning estimate", sourceType: latestEstimate.sourceType };
  return { label: "Planning estimate", sourceType: "Inferred" as BackendSourceType };
}

function providerCostSummary(estimates: BackendProviderEstimate[]) {
  const totalsByProvider = backendCostProviders.map((provider) => ({
    provider,
    ...providerTotal(estimates, provider),
  }));
  const recommendedRow = estimates.find((estimate) => estimate.recommended);
  const cheapest = [...totalsByProvider].filter((item) => item.expected > 0).sort((a, b) => a.expected - b.expected)[0];
  const selectedProvider = recommendedRow?.provider ?? cheapest?.provider;
  const selectedTotal = selectedProvider ? providerTotal(estimates, selectedProvider) : { low: 0, expected: 0, high: 0 };
  const live = estimates.some((estimate) => estimate.sourceType === "Live");
  const manual = estimates.some((estimate) => estimate.sourceType === "Manual");
  return {
    ...selectedTotal,
    recommendedProvider: selectedProvider,
    recommendationReason: recommendedRow?.recommendationReason ?? (selectedProvider ? "Lowest expected planning estimate with current assumptions." : ""),
    sourceType: live ? "Live" as BackendSourceType : manual ? "Manual" as BackendSourceType : "Inferred" as BackendSourceType,
    expected: selectedTotal.expected,
  };
}

function providerTotal(estimates: BackendProviderEstimate[], provider: BackendCostProvider) {
  return estimates
    .filter((estimate) => estimate.provider === provider)
    .reduce(
      (total, estimate) => ({
        low: total.low + estimate.low,
        expected: total.expected + estimate.expected,
        high: total.high + estimate.high,
      }),
      { low: 0, expected: 0, high: 0 },
    );
}

function securitySeverityCounts(checks: BackendSecurityCheck[]) {
  return checks.reduce<Record<BackendSeverity, number>>(
    (counts, check) => ({ ...counts, [check.severity]: counts[check.severity] + 1 }),
    { Critical: 0, High: 0, Medium: 0, Low: 0 },
  );
}

function capacityForecast(profiles: BackendStorageProfile[], snapshots: BackendUsageSnapshot[]) {
  const liveSnapshot = snapshots.find((snapshot) => snapshot.sourceType === "Live");
  const maxSaturation = Math.max(0, ...snapshots.map((snapshot) => snapshot.saturationPercent ?? 0));
  const dailyGrowth = profiles.reduce((sum, profile) => sum + (profile.dailyGrowthGb ?? 0), 0);
  const liveProfile = profiles.some((profile) => profile.sourceType === "Live");
  if (maxSaturation >= 85 || dailyGrowth >= 5) {
    return { label: "Upgrade soon", sourceType: liveSnapshot || liveProfile ? "Live" as BackendSourceType : "Manual" as BackendSourceType, reason: "Growth or saturation is above the v1 comfort range." };
  }
  if (maxSaturation >= 65 || dailyGrowth >= 1) {
    return { label: "Watch", sourceType: liveSnapshot || liveProfile ? "Live" as BackendSourceType : "Manual" as BackendSourceType, reason: "Capacity is acceptable, but growth deserves review before launch." };
  }
  if (profiles.length || snapshots.length) {
    return { label: "Safe", sourceType: liveSnapshot || liveProfile ? "Live" as BackendSourceType : "Manual" as BackendSourceType, reason: "Current estimates do not indicate an immediate scaling constraint." };
  }
  return { label: "Watch", sourceType: "Inferred" as BackendSourceType, reason: "No telemetry exists yet, so capacity should stay visible as a planning risk." };
}

function nodeMatchesBackendService(node: WarMapNode, service: string) {
  const text = `${node.title} ${node.description} ${node.category}`.toLowerCase();
  const keywords: Record<string, string[]> = {
    API: ["api", "route", "http"],
    Auth: ["auth", "identity", "workspace access"],
    Jobs: ["job", "agent", "worker", "bullmq"],
    Storage: ["storage", "database", "persistence"],
    Queue: ["queue", "bullmq", "async"],
    Cache: ["cache", "redis"],
    Worker: ["worker", "agent"],
  };
  return (keywords[service] ?? [service.toLowerCase()]).some((keyword) => text.includes(keyword));
}

function inferBackendSuggestions(
  nodes: WarMapNode[],
  requirements: BackendHostingRequirement[],
  checks: BackendSecurityCheck[],
  signals: BackendReliabilitySignal[],
): BackendSuggestion[] {
  const suggestions: BackendSuggestion[] = [];
  const hasTitle = (title: string) =>
    requirements.some((item) => item.title === title) ||
    checks.some((item) => item.title === title) ||
    signals.some((item) => item.title === title);
  const add = (suggestion: BackendSuggestion) => {
    if (!hasTitle(suggestion.title)) suggestions.push(suggestion);
  };
  const findNodes = (keywords: string[]) =>
    nodes.filter((node) => keywords.some((keyword) => `${node.title} ${node.description} ${node.category}`.toLowerCase().includes(keyword)));

  const authNodes = findNodes(["auth", "identity"]);
  if (authNodes.length) {
    add({ id: "backend_auth_provider", kind: "hosting", title: "Auth provider and session storage", detail: "Auth node implies provider choice, session storage, and production secrets.", status: "Planned", sourceType: "Inferred", linkedNodeIds: authNodes.map((node) => node.id) });
    add({ id: "backend_auth_audit", kind: "security", title: "Authentication failure logging", detail: "Auth needs audit events without logging tokens or sensitive personal data.", status: "Missing", sourceType: "Inferred", linkedNodeIds: authNodes.map((node) => node.id) });
  }

  const jobNodes = findNodes(["job", "agent", "worker", "async"]);
  if (jobNodes.length) {
    add({ id: "backend_queue", kind: "hosting", title: "Queue and worker deployment", detail: "Job layer implies queue service, retries, worker process, and dead-letter handling.", status: "Planned", sourceType: "Inferred", linkedNodeIds: jobNodes.map((node) => node.id) });
    add({ id: "backend_worker_health", kind: "reliability", title: "Queue and worker health", detail: "Track queue depth, retry failures, and worker availability.", status: "Missing", sourceType: "Inferred", linkedNodeIds: jobNodes.map((node) => node.id) });
  }

  const validationNodes = findNodes(["validation", "contract", "zod"]);
  if (validationNodes.length) {
    add({ id: "backend_validation", kind: "security", title: "Request validation coverage", detail: "Validation node implies request validation, contract coverage, and validation failure logging.", status: "Partial", sourceType: "Inferred", linkedNodeIds: validationNodes.map((node) => node.id) });
  }

  const apiNodes = findNodes(["api", "route", "http"]);
  if (apiNodes.length) {
    add({ id: "backend_rate_limit", kind: "security", title: "Rate limiting and ingress controls", detail: "API layer needs rate limiting, ingress rules, health checks, and request metrics.", status: "Missing", sourceType: "Inferred", linkedNodeIds: apiNodes.map((node) => node.id) });
    add({ id: "backend_health_checks", kind: "reliability", title: "Health check coverage", detail: "Expose health checks before production deployment.", status: "Missing", sourceType: "Inferred", linkedNodeIds: apiNodes.map((node) => node.id) });
  }

  const deployNodes = findNodes(["deploy", "release", "rollback", "hosting"]);
  if (deployNodes.length || nodes.some((node) => node.id === "node_backend")) {
    const linkedNodeIds = (deployNodes.length ? deployNodes : nodes.slice(0, 1)).map((node) => node.id);
    add({ id: "backend_release_context", kind: "reliability", title: "Release and rollback context", detail: "Track deployed version, environment, last change time, rollback readiness, logs, and backups.", status: "Planned", sourceType: "Inferred", linkedNodeIds });
    add({ id: "backend_backup_restore", kind: "reliability", title: "Backup freshness and restore test", detail: "Backend readiness needs backup recency and restore confidence.", status: "Missing", sourceType: "Inferred", linkedNodeIds });
  }

  return suggestions;
}

function toVirtualProviderRows(): BackendProviderEstimate[] {
  const createdAt = nowIso();
  return defaultBackendCostRows.map((row, index) => ({
    id: `baseline_provider_${index}`,
    status: "Planned",
    sourceType: "Inferred",
    lastUpdatedAt: createdAt,
    linkedNodeIds: [],
    evidenceUrl: undefined,
    environment: "Production",
    notes: "",
    createdAt,
    updatedAt: createdAt,
    ...row,
  }));
}

function formatStorageGb(value: number) {
  if (value >= 1024) return `${(value / 1024).toFixed(1)} TB`;
  return `${value.toFixed(value >= 10 ? 0 : 1)} GB`;
}

type ApiDashboardTab = "keys" | "research" | "costs" | "signals";

const apiTabs: Array<{ id: ApiDashboardTab; label: string; icon: ReactNode }> = [
  { id: "keys", label: "Integrations", icon: <KeyRound size={14} /> },
  { id: "research", label: "Research", icon: <FileSearch size={14} /> },
  { id: "costs", label: "Cost Planning", icon: <DollarSign size={14} /> },
  { id: "signals", label: "Signals", icon: <Wand2 size={14} /> },
];

const emptyCost = { low: 0, expected: 0, high: 0 };

function ApiIntegrationsDashboard({ notes, nodes }: { notes: Note[]; nodes: WarMapNode[] }) {
  const [activeTab, setActiveTab] = useState<ApiDashboardTab>("keys");
  const [showApiForm, setShowApiForm] = useState(false);
  const activeWarMapViewId = useWarRoomStore((state) => state.activeWarMapViewId);
  const apiRequirements = useWarRoomStore((state) => state.apiRequirements);
  const apiResearchItems = useWarRoomStore((state) => state.apiResearchItems);
  const roles = useWarRoomStore((state) => state.roles);
  const tasks = useWarRoomStore((state) => state.tasks);
  const decisions = useWarRoomStore((state) => state.decisions);
  const addApiRequirement = useWarRoomStore((state) => state.addApiRequirement);
  const updateApiRequirement = useWarRoomStore((state) => state.updateApiRequirement);
  const deleteApiRequirement = useWarRoomStore((state) => state.deleteApiRequirement);
  const acceptApiSuggestion = useWarRoomStore((state) => state.acceptApiSuggestion);
  const linkApiRequirementToNode = useWarRoomStore((state) => state.linkApiRequirementToNode);
  const unlinkApiRequirementFromNode = useWarRoomStore((state) => state.unlinkApiRequirementFromNode);
  const addApiResearchItem = useWarRoomStore((state) => state.addApiResearchItem);
  const updateApiResearchItem = useWarRoomStore((state) => state.updateApiResearchItem);
  const deleteApiResearchItem = useWarRoomStore((state) => state.deleteApiResearchItem);

  const visibleNodes = useMemo(() => {
    const activeViewNodes = nodes.filter((node) => node.viewId === activeWarMapViewId);
    return activeViewNodes.length ? activeViewNodes : nodes;
  }, [activeWarMapViewId, nodes]);
  const suggestions = useMemo(
    () => inferApiSuggestions(visibleNodes, notes, apiRequirements),
    [apiRequirements, notes, visibleNodes],
  );
  const totals = useMemo(() => costTotals(apiRequirements), [apiRequirements]);
  const metrics = useMemo(() => integrationMetrics(apiRequirements), [apiRequirements]);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-3">
      <section className="mb-3 grid grid-cols-7 gap-3 max-2xl:grid-cols-4 max-xl:grid-cols-2 max-sm:grid-cols-1">
        <ApiMetric label="Integrations" value={apiRequirements.length} tone="cyan" />
        <ApiMetric label="Prod ready" value={metrics.productionReady} tone="green" />
        <ApiMetric label="Missing secret" value={metrics.missingSecrets} tone="amber" />
        <ApiMetric label="Unresearched" value={metrics.unresearched} tone="violet" />
        <ApiMetric label="Unowned" value={metrics.unowned} tone="amber" />
        <ApiMetric label="Blocked" value={metrics.blocked} tone="amber" />
        <ApiMetric label="Expected / mo" value={formatCurrency(totals.expected)} tone="violet" />
      </section>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1">
          {apiTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex h-9 items-center gap-2 rounded border px-3 text-xs",
                activeTab === tab.id
                  ? "border-accent-400/30 bg-accent-400/10 text-accent-100"
                  : "border-slate-800 bg-board-950/70 text-slate-400 hover:border-slate-600 hover:text-slate-100",
              )}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
        <ControlButton onClick={() => setShowApiForm((open) => !open)}>
          <Plus size={14} /> Integration
        </ControlButton>
      </div>

      {showApiForm && (
        <ApiRequirementForm
          nodes={nodes}
          onCancel={() => setShowApiForm(false)}
          onSubmit={(input) => {
            addApiRequirement(input);
            setShowApiForm(false);
          }}
        />
      )}

      {activeTab === "keys" && (
        <ApiKeysTab
          requirements={apiRequirements}
          nodes={nodes}
          roles={roles}
          tasks={tasks}
          decisions={decisions}
          onUpdate={updateApiRequirement}
          onDelete={deleteApiRequirement}
          onLinkNode={linkApiRequirementToNode}
          onUnlinkNode={unlinkApiRequirementFromNode}
        />
      )}
      {activeTab === "research" && (
        <ApiResearchTab
          notes={notes}
          nodes={nodes}
          requirements={apiRequirements}
          researchItems={apiResearchItems}
          onAdd={addApiResearchItem}
          onUpdate={updateApiResearchItem}
          onDelete={deleteApiResearchItem}
        />
      )}
      {activeTab === "costs" && <ApiCostsTab requirements={apiRequirements} onUpdate={updateApiRequirement} />}
      {activeTab === "signals" && (
        <ApiSignalsTab
          suggestions={suggestions}
          requirements={apiRequirements}
          nodes={visibleNodes}
          onAccept={acceptApiSuggestion}
        />
      )}
    </div>
  );
}

function ApiRequirementForm({
  nodes,
  onSubmit,
  onCancel,
}: {
  nodes: WarMapNode[];
  onSubmit: (input: Partial<ApiRequirement> & Pick<ApiRequirement, "name">) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState("");
  const [purpose, setPurpose] = useState("");
  const [category, setCategory] = useState("General");
  const [keyName, setKeyName] = useState("");
  const [authType, setAuthType] = useState<ApiAuthType>("API key");
  const [priority, setPriority] = useState<Priority>("Medium");
  const [linkedNodeId, setLinkedNodeId] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;
    onSubmit({
      name: cleanName,
      purpose,
      category: category.trim() || "General",
      keyName,
      authType,
      priority,
      sourceType: "Manual",
      linkedNodeIds: linkedNodeId ? [linkedNodeId] : [],
    });
  }

  return (
    <form onSubmit={submit} className="mb-3 rounded border border-accent-400/20 bg-accent-400/5 p-3">
      <div className="grid gap-2 xl:grid-cols-[1.1fr_1.5fr_0.9fr_0.9fr]">
        <input value={name} onChange={(event) => setName(event.target.value)} placeholder="API name" className={fieldClass} />
        <input value={purpose} onChange={(event) => setPurpose(event.target.value)} placeholder="Purpose" className={fieldClass} />
        <input value={category} onChange={(event) => setCategory(event.target.value)} placeholder="Category" className={fieldClass} />
        <input value={keyName} onChange={(event) => setKeyName(event.target.value)} placeholder="ENV key" className={fieldClass} />
      </div>
      <div className="mt-2 grid gap-2 md:grid-cols-[1fr_1fr_1.2fr_auto]">
        <select value={authType} onChange={(event) => setAuthType(event.target.value as ApiAuthType)} className={fieldClass}>
          {apiAuthTypes.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select value={priority} onChange={(event) => setPriority(event.target.value as Priority)} className={fieldClass}>
          {priorities.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select value={linkedNodeId} onChange={(event) => setLinkedNodeId(event.target.value)} className={fieldClass}>
          <option value="">No node link</option>
          {nodes.map((node) => <option key={node.id} value={node.id}>{node.title}</option>)}
        </select>
        <div className="flex gap-2">
          <ControlButton type="submit" className="h-9 px-3 text-xs"><Plus size={13} /> Add</ControlButton>
          <ControlButton type="button" variant="ghost" onClick={onCancel} className="h-9 px-3 text-xs"><X size={13} /></ControlButton>
        </div>
      </div>
    </form>
  );
}

function ApiKeysTab({
  requirements,
  nodes,
  roles,
  tasks,
  decisions,
  onUpdate,
  onDelete,
  onLinkNode,
  onUnlinkNode,
}: {
  requirements: ApiRequirement[];
  nodes: WarMapNode[];
  roles: Array<{ id: string; name: string }>;
  tasks: Task[];
  decisions: Decision[];
  onUpdate: (id: string, patch: Partial<ApiRequirement>) => void;
  onDelete: (id: string) => void;
  onLinkNode: (apiId: string, nodeId: string) => void;
  onUnlinkNode: (apiId: string, nodeId: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<ApiRequirementStatus | "All">("All");
  const [environmentFilter, setEnvironmentFilter] = useState<ApiEnvironmentName | "All">("All");
  const [ownerFilter, setOwnerFilter] = useState("All");
  const [healthFilter, setHealthFilter] = useState<ApiHealthStatus | "All">("All");
  const [researchFilter, setResearchFilter] = useState<"All" | "Researched" | "Unresearched" | "Stale">("All");
  const [issueFilter, setIssueFilter] = useState<"All" | "Missing secret" | "Blocked" | "Unlinked work">("All");
  const [selectedId, setSelectedId] = useState<string | undefined>(requirements[0]?.id);
  const nodesById = new Map(nodes.map((node) => [node.id, node]));
  const tasksById = new Map(tasks.map((task) => [task.id, task]));
  const decisionsById = new Map(decisions.map((decision) => [decision.id, decision]));

  const filteredRequirements = requirements.filter((requirement) => {
    const text = `${requirement.name} ${requirement.purpose} ${requirement.category} ${requirement.keyName}`.toLowerCase();
    const matchesQuery = !query.trim() || text.includes(query.trim().toLowerCase());
    const matchesStatus = statusFilter === "All" || requirement.status === statusFilter;
    const matchesEnvironment =
      environmentFilter === "All" ||
      requirement.environments.some((environment) => environment.environment === environmentFilter && environment.configStatus !== "Not needed");
    const matchesOwner =
      ownerFilter === "All" ||
      (ownerFilter === "Unowned" ? !requirement.ownerRoleId : requirement.ownerRoleId === ownerFilter);
    const matchesHealth =
      healthFilter === "All" ||
      requirement.operationalStatus === healthFilter ||
      requirement.environments.some((environment) => environment.healthStatus === healthFilter);
    const matchesResearch =
      researchFilter === "All" ||
      (researchFilter === "Researched" && Boolean(requirement.researchedAt)) ||
      (researchFilter === "Unresearched" && !requirement.researchedAt) ||
      (researchFilter === "Stale" && isStale(requirement.researchedAt));
    const matchesIssue =
      issueFilter === "All" ||
      (issueFilter === "Missing secret" && hasMissingSecret(requirement)) ||
      (issueFilter === "Blocked" && requirement.status === "Blocked") ||
      (issueFilter === "Unlinked work" && requirement.linkedNodeIds.length + requirement.linkedTaskIds.length + requirement.linkedDecisionIds.length === 0);
    return matchesQuery && matchesStatus && matchesEnvironment && matchesOwner && matchesHealth && matchesResearch && matchesIssue;
  });
  const selectedRequirement =
    filteredRequirements.find((requirement) => requirement.id === selectedId) ??
    filteredRequirements[0] ??
    requirements[0];

  if (!requirements.length) {
    return <EmptyState title="No integrations tracked" body="Add a service manually or accept a signal." />;
  }

  return (
    <div className="grid gap-3 2xl:grid-cols-[minmax(0,1fr)_420px]">
      <section className="min-w-0 space-y-3">
        <div className="grid gap-2 rounded border border-slate-800 bg-board-900/70 p-3 xl:grid-cols-[1.3fr_repeat(6,minmax(120px,1fr))]">
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search services, keys, categories" className={fieldClass} />
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as ApiRequirementStatus | "All")} className={fieldClass}>
            <option>All</option>
            {apiRequirementStatuses.map((status) => <option key={status}>{status}</option>)}
          </select>
          <select value={environmentFilter} onChange={(event) => setEnvironmentFilter(event.target.value as ApiEnvironmentName | "All")} className={fieldClass}>
            <option>All</option>
            {apiEnvironmentNames.map((environment) => <option key={environment}>{environment}</option>)}
          </select>
          <select value={ownerFilter} onChange={(event) => setOwnerFilter(event.target.value)} className={fieldClass}>
            <option>All</option>
            <option>Unowned</option>
            {roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
          </select>
          <select value={healthFilter} onChange={(event) => setHealthFilter(event.target.value as ApiHealthStatus | "All")} className={fieldClass}>
            <option>All</option>
            {apiHealthStatuses.map((health) => <option key={health}>{health}</option>)}
          </select>
          <select value={researchFilter} onChange={(event) => setResearchFilter(event.target.value as typeof researchFilter)} className={fieldClass}>
            <option>All</option>
            <option>Researched</option>
            <option>Unresearched</option>
            <option>Stale</option>
          </select>
          <select value={issueFilter} onChange={(event) => setIssueFilter(event.target.value as typeof issueFilter)} className={fieldClass}>
            <option>All</option>
            <option>Missing secret</option>
            <option>Blocked</option>
            <option>Unlinked work</option>
          </select>
        </div>

        <div className="overflow-hidden rounded border border-slate-800 bg-board-900/70">
          <div className="grid grid-cols-[1.4fr_0.75fr_1fr_0.9fr_0.8fr_0.8fr_0.7fr] gap-2 border-b border-slate-800 px-3 py-2 text-[10px] uppercase text-slate-600 max-xl:hidden">
            <span>Service</span>
            <span>Owner</span>
            <span>Environments</span>
            <span>Prod readiness</span>
            <span>Health</span>
            <span>Spend</span>
            <span>Work</span>
          </div>
          {filteredRequirements.length ? filteredRequirements.map((requirement) => {
            const owner = roles.find((role) => role.id === requirement.ownerRoleId);
            const production = requirement.environments.find((environment) => environment.environment === "Production");
            const linkedWork = requirement.linkedNodeIds.length + requirement.linkedTaskIds.length + requirement.linkedDecisionIds.length;
            return (
              <button
                key={requirement.id}
                onClick={() => setSelectedId(requirement.id)}
                className={cn(
                  "grid w-full grid-cols-[1.4fr_0.75fr_1fr_0.9fr_0.8fr_0.8fr_0.7fr] gap-2 border-b border-slate-800 px-3 py-2 text-left text-xs last:border-b-0 hover:bg-board-800/60 max-xl:grid-cols-1",
                  selectedRequirement?.id === requirement.id && "bg-accent-400/5",
                )}
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium text-slate-100">{requirement.name}</span>
                  <span className="block truncate text-[11px] text-slate-500">{requirement.category} / {requirement.keyName || "No env key"}</span>
                </span>
                <span className="text-slate-400">{owner?.name ?? "Unowned"}</span>
                <span className="flex flex-wrap gap-1">
                  {requirement.environments.map((environment) => (
                    <span key={environment.environment} className={cn("rounded border px-1.5 py-0.5 text-[10px]", environment.configStatus === "Configured" ? "border-success-300/20 bg-success-300/10 text-success-100" : environment.configStatus === "Blocked" ? "border-danger-300/20 bg-danger-300/10 text-danger-100" : "border-slate-700 bg-board-950 text-slate-400")}>
                      {environment.environment.slice(0, 4)}
                    </span>
                  ))}
                </span>
                <span className={cn("text-slate-400", isProductionReady(requirement) && "text-success-200")}>
                  {isProductionReady(requirement) ? "Ready" : production?.configStatus ?? "Needed"}
                </span>
                <span className={healthTextClass(requirement.operationalStatus)}>{requirement.operationalStatus}</span>
                <span className="text-slate-300">{formatCurrency(integrationExpectedCost(requirement))}</span>
                <span className={linkedWork ? "text-slate-300" : "text-warning-200"}>{linkedWork || "None"}</span>
              </button>
            );
          }) : <div className="p-4 text-xs text-slate-600">No integrations match the current filters.</div>}
        </div>
      </section>

      {selectedRequirement && (
        <IntegrationDetailPanel
          requirement={selectedRequirement}
          nodes={nodes}
          nodesById={nodesById}
          roles={roles}
          tasks={tasks}
          tasksById={tasksById}
          decisions={decisions}
          decisionsById={decisionsById}
          onUpdate={onUpdate}
          onDelete={onDelete}
          onLinkNode={onLinkNode}
          onUnlinkNode={onUnlinkNode}
        />
      )}
    </div>
  );
}

function IntegrationDetailPanel({
  requirement,
  nodes,
  nodesById,
  roles,
  tasks,
  tasksById,
  decisions,
  decisionsById,
  onUpdate,
  onDelete,
  onLinkNode,
  onUnlinkNode,
}: {
  requirement: ApiRequirement;
  nodes: WarMapNode[];
  nodesById: Map<string, WarMapNode>;
  roles: Array<{ id: string; name: string }>;
  tasks: Task[];
  tasksById: Map<string, Task>;
  decisions: Decision[];
  decisionsById: Map<string, Decision>;
  onUpdate: (id: string, patch: Partial<ApiRequirement>) => void;
  onDelete: (id: string) => void;
  onLinkNode: (apiId: string, nodeId: string) => void;
  onUnlinkNode: (apiId: string, nodeId: string) => void;
}) {
  const linkedNodes = requirement.linkedNodeIds
    .map((nodeId) => nodesById.get(nodeId))
    .filter((node): node is WarMapNode => Boolean(node));
  const candidateNodes = nodes.filter((node) => !requirement.linkedNodeIds.includes(node.id));
  const linkedTasks = requirement.linkedTaskIds
    .map((taskId) => tasksById.get(taskId))
    .filter((task): task is Task => Boolean(task));
  const linkedDecisions = requirement.linkedDecisionIds
    .map((decisionId) => decisionsById.get(decisionId))
    .filter((decision): decision is Decision => Boolean(decision));

  function updateEnvironment(environmentName: ApiEnvironmentName, patch: Partial<ApiRequirement["environments"][number]>) {
    onUpdate(requirement.id, {
      environments: requirement.environments.map((environment) =>
        environment.environment === environmentName ? { ...environment, ...patch } : environment,
      ),
    });
  }

  return (
    <aside className="min-w-0 space-y-3 rounded border border-slate-800 bg-board-900/70 p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <input value={requirement.name} onChange={(event) => onUpdate(requirement.id, { name: event.target.value })} className="w-full bg-transparent text-base font-semibold text-slate-100 outline-none" />
          <div className="mt-1 flex flex-wrap gap-1">
            <StatusPill status={requirement.status} />
            <span className={cn("rounded border px-2 py-1 text-[11px]", healthBadgeClass(requirement.operationalStatus))}>{requirement.operationalStatus}</span>
            {hasMissingSecret(requirement) && <span className="rounded border border-warning-300/20 bg-warning-300/10 px-2 py-1 text-[11px] text-warning-100">Missing secret</span>}
          </div>
        </div>
        <button onClick={() => onDelete(requirement.id)} className="rounded border border-slate-800 p-2 text-slate-500 hover:border-danger-400/40 hover:text-danger-200" title="Delete integration">
          <Trash2 size={14} />
        </button>
      </div>

      <textarea value={requirement.purpose} onChange={(event) => onUpdate(requirement.id, { purpose: event.target.value })} rows={3} placeholder="Purpose" className={cn(fieldClass, "h-auto resize-none py-2")} />

      <div className="grid gap-2 md:grid-cols-2">
        <input value={requirement.category} onChange={(event) => onUpdate(requirement.id, { category: event.target.value })} placeholder="Category" className={fieldClass} />
        <input value={requirement.keyName} onChange={(event) => onUpdate(requirement.id, { keyName: event.target.value })} placeholder="Default env key" className={fieldClass} />
        <select value={requirement.authType} onChange={(event) => onUpdate(requirement.id, { authType: event.target.value as ApiAuthType })} className={fieldClass}>
          {apiAuthTypes.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select value={requirement.status} onChange={(event) => onUpdate(requirement.id, { status: event.target.value as ApiRequirementStatus })} className={fieldClass}>
          {apiRequirementStatuses.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select value={requirement.sourceType} onChange={(event) => onUpdate(requirement.id, { sourceType: event.target.value as ApiSourceType })} className={fieldClass}>
          {apiSourceTypes.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select value={requirement.ownerRoleId} onChange={(event) => onUpdate(requirement.id, { ownerRoleId: event.target.value })} className={fieldClass}>
          <option value="">Unowned</option>
          {roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
        </select>
        <select value={requirement.operationalStatus} onChange={(event) => onUpdate(requirement.id, { operationalStatus: event.target.value as ApiHealthStatus })} className={fieldClass}>
          {apiHealthStatuses.map((health) => <option key={health}>{health}</option>)}
        </select>
        <select value={requirement.webhookStatus} onChange={(event) => onUpdate(requirement.id, { webhookStatus: event.target.value as ApiRequirement["webhookStatus"] })} className={fieldClass}>
          {apiWebhookStatuses.map((status) => <option key={status}>{status}</option>)}
        </select>
      </div>

      <DashboardPanel title="Environments" icon={<Server size={14} />}>
        <div className="space-y-2">
          {requirement.environments.map((environment) => (
            <div key={environment.environment} className="grid gap-2 rounded border border-slate-800 bg-board-950/70 p-2">
              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-200">
                  <input type="checkbox" checked={environment.enabled} onChange={(event) => updateEnvironment(environment.environment, { enabled: event.target.checked })} />
                  {environment.environment}
                </label>
                <ControlButton type="button" variant="ghost" onClick={() => updateEnvironment(environment.environment, { lastVerifiedAt: nowIso() })} className="h-7 px-2 text-[11px]">
                  <Clock3 size={12} /> Verify
                </ControlButton>
              </div>
              <div className="grid gap-2 md:grid-cols-2">
                <select value={environment.configStatus} onChange={(event) => updateEnvironment(environment.environment, { configStatus: event.target.value as ApiRequirement["environments"][number]["configStatus"] })} className={fieldClass}>
                  {apiEnvironmentConfigStatuses.map((status) => <option key={status}>{status}</option>)}
                </select>
                <select value={environment.secretStatus} onChange={(event) => updateEnvironment(environment.environment, { secretStatus: event.target.value as ApiRequirement["environments"][number]["secretStatus"] })} className={fieldClass}>
                  {apiSecretStatuses.map((status) => <option key={status}>{status}</option>)}
                </select>
                <select value={environment.healthStatus} onChange={(event) => updateEnvironment(environment.environment, { healthStatus: event.target.value as ApiHealthStatus })} className={fieldClass}>
                  {apiHealthStatuses.map((status) => <option key={status}>{status}</option>)}
                </select>
                <input value={environment.secretName} onChange={(event) => updateEnvironment(environment.environment, { secretName: event.target.value })} placeholder="Secret/env var" className={fieldClass} />
                <input value={environment.quotaStatus} onChange={(event) => updateEnvironment(environment.environment, { quotaStatus: event.target.value })} placeholder="Quota/rate limit" className={fieldClass} />
                <CostInput label="Expected / mo" value={environment.expectedMonthlyCost} onChange={(expectedMonthlyCost) => updateEnvironment(environment.environment, { expectedMonthlyCost })} />
              </div>
              <textarea value={environment.notes} onChange={(event) => updateEnvironment(environment.environment, { notes: event.target.value })} rows={2} placeholder="Verification notes" className={cn(fieldClass, "h-auto resize-none py-2")} />
              <div className={cn("text-[11px]", isStale(environment.lastVerifiedAt) ? "text-warning-200" : "text-slate-500")}>
                Last verified: {environment.lastVerifiedAt ? formatDate(environment.lastVerifiedAt) : "Never"}
              </div>
            </div>
          ))}
        </div>
      </DashboardPanel>

      <DashboardPanel title="Ownership & Review" icon={<ClipboardCheck size={14} />}>
        <div className="grid gap-2 md:grid-cols-2">
          <select value={requirement.reviewCadence} onChange={(event) => onUpdate(requirement.id, { reviewCadence: event.target.value as ApiRequirement["reviewCadence"] })} className={fieldClass}>
            {apiReviewCadences.map((cadence) => <option key={cadence}>{cadence}</option>)}
          </select>
          <input type="date" value={requirement.nextReviewAt ?? ""} onChange={(event) => onUpdate(requirement.id, { nextReviewAt: event.target.value || undefined })} className={fieldClass} />
          <select value={requirement.approvedDecisionId ?? ""} onChange={(event) => onUpdate(requirement.id, { approvedDecisionId: event.target.value || undefined })} className={fieldClass}>
            <option value="">No approval decision</option>
            {decisions.map((decision) => <option key={decision.id} value={decision.id}>{decision.title}</option>)}
          </select>
          <input type="date" value={requirement.contractRenewalDate ?? ""} onChange={(event) => onUpdate(requirement.id, { contractRenewalDate: event.target.value || undefined })} className={fieldClass} />
        </div>
        <textarea value={requirement.quotaNotes} onChange={(event) => onUpdate(requirement.id, { quotaNotes: event.target.value })} rows={2} placeholder="Quota, rate-limit, support, or contract notes" className={cn(fieldClass, "mt-2 h-auto resize-none py-2")} />
      </DashboardPanel>

      <DashboardPanel title="Linked Work" icon={<Link2 size={14} />}>
        <div className="grid gap-2">
          <select value="" onChange={(event) => event.target.value && onLinkNode(requirement.id, event.target.value)} className={fieldClass}>
            <option value="">Link node</option>
            {candidateNodes.map((node) => <option key={node.id} value={node.id}>{node.title}</option>)}
          </select>
          <select value="" onChange={(event) => event.target.value && onUpdate(requirement.id, { linkedTaskIds: Array.from(new Set([...requirement.linkedTaskIds, event.target.value])) })} className={fieldClass}>
            <option value="">Link task</option>
            {tasks.filter((task) => !requirement.linkedTaskIds.includes(task.id)).map((task) => <option key={task.id} value={task.id}>{task.title}</option>)}
          </select>
          <select value="" onChange={(event) => event.target.value && onUpdate(requirement.id, { linkedDecisionIds: Array.from(new Set([...requirement.linkedDecisionIds, event.target.value])) })} className={fieldClass}>
            <option value="">Link decision</option>
            {decisions.filter((decision) => !requirement.linkedDecisionIds.includes(decision.id)).map((decision) => <option key={decision.id} value={decision.id}>{decision.title}</option>)}
          </select>
        </div>
        <div className="mt-2 flex flex-wrap gap-1">
          {linkedNodes.map((node) => (
            <button key={node.id} onClick={() => onUnlinkNode(requirement.id, node.id)} className="inline-flex items-center gap-1 rounded border border-slate-800 bg-board-950 px-2 py-1 text-[11px] text-slate-300 hover:border-danger-400/30">{node.title} <X size={11} /></button>
          ))}
          {linkedTasks.map((task) => (
            <button key={task.id} onClick={() => onUpdate(requirement.id, { linkedTaskIds: requirement.linkedTaskIds.filter((taskId) => taskId !== task.id) })} className="inline-flex items-center gap-1 rounded border border-slate-800 bg-board-950 px-2 py-1 text-[11px] text-slate-300 hover:border-danger-400/30">{task.title} <X size={11} /></button>
          ))}
          {linkedDecisions.map((decision) => (
            <button key={decision.id} onClick={() => onUpdate(requirement.id, { linkedDecisionIds: requirement.linkedDecisionIds.filter((decisionId) => decisionId !== decision.id) })} className="inline-flex items-center gap-1 rounded border border-slate-800 bg-board-950 px-2 py-1 text-[11px] text-slate-300 hover:border-danger-400/30">{decision.title} <X size={11} /></button>
          ))}
          {!linkedNodes.length && !linkedTasks.length && !linkedDecisions.length && <span className="text-[11px] text-slate-600">No linked work</span>}
        </div>
      </DashboardPanel>

      <DashboardPanel title="Research Stamp" icon={<FileSearch size={14} />}>
        <div className={cn("text-xs", isStale(requirement.researchedAt) ? "text-warning-200" : "text-slate-400")}>
          {requirement.researchedAt ? `Researched ${formatDate(requirement.researchedAt)}` : "No research stamp"}
        </div>
        <div className="mt-2 flex gap-2">
          <ControlButton type="button" variant="ghost" onClick={() => onUpdate(requirement.id, { researchedAt: nowIso() })} className="h-8 px-2 text-xs"><Clock3 size={13} /> Stamp</ControlButton>
          <ControlButton type="button" variant="ghost" onClick={() => onUpdate(requirement.id, { researchedAt: undefined })} className="h-8 px-2 text-xs"><X size={13} /></ControlButton>
        </div>
      </DashboardPanel>
    </aside>
  );
}

function ApiResearchTab({
  notes,
  nodes,
  requirements,
  researchItems,
  onAdd,
  onUpdate,
  onDelete,
}: {
  notes: Note[];
  nodes: WarMapNode[];
  requirements: ApiRequirement[];
  researchItems: ApiResearchItem[];
  onAdd: (input: Partial<ApiResearchItem> & Pick<ApiResearchItem, "title">) => string;
  onUpdate: (id: string, patch: Partial<ApiResearchItem>) => void;
  onDelete: (id: string) => void;
}) {
  const ideaNotes = notes.filter((note) => note.category === "Original Idea");
  const ideaPreview = [
    ...ideaNotes.slice(0, 3).map((note) => note.body || note.title),
    ...nodes.slice(0, 6).map((node) => `${node.title}: ${node.description}`),
  ].filter(Boolean);
  const providerComparisons = requirements.flatMap((requirement) =>
    requirement.providerComparisons.map((provider) => ({
      ...provider,
      integrationName: requirement.name,
      integrationId: requirement.id,
    })),
  );

  return (
    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_320px]">
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="text-sm font-semibold text-slate-100">Integration Research</div>
          <ControlButton onClick={() => onAdd({ title: "Integration research finding" })} className="h-9 px-3 text-xs"><Plus size={13} /> Finding</ControlButton>
        </div>
        {researchItems.length ? researchItems.map((item) => {
          const relatedApis = requirements.filter((api) => item.relatedApiIds.includes(api.id));
          const missingRelatedApiIds = item.relatedApiIds.filter((apiId) => !requirements.some((api) => api.id === apiId));
          return (
            <article key={item.id} className="rounded border border-slate-800 bg-board-900/70 p-3">
              <div className="mb-2 grid grid-cols-[1fr_auto] gap-2">
                <div className="min-w-0">
                  <input value={item.title} onChange={(event) => onUpdate(item.id, { title: event.target.value })} className="w-full min-w-0 bg-transparent text-sm font-semibold text-slate-100 outline-none" />
                  <div className="mt-1 text-[10px] uppercase text-slate-600">Updated {formatDate(item.updatedAt)}</div>
                </div>
                <button onClick={() => onDelete(item.id)} className="rounded border border-slate-800 p-2 text-slate-500 hover:border-danger-400/40 hover:text-danger-200" title="Delete research item"><Trash2 size={13} /></button>
              </div>
              <textarea value={item.summary} onChange={(event) => onUpdate(item.id, { summary: event.target.value })} rows={4} placeholder="Finding summary" className={cn(fieldClass, "h-auto resize-none py-2")} />
              <div className="mt-2 grid gap-2 md:grid-cols-3">
                <input value={item.providerName} onChange={(event) => onUpdate(item.id, { providerName: event.target.value })} placeholder="Provider" className={fieldClass} />
                <input value={item.source} onChange={(event) => onUpdate(item.id, { source: event.target.value })} placeholder="Source" className={fieldClass} />
                <input value={item.citationUrl ?? ""} onChange={(event) => onUpdate(item.id, { citationUrl: event.target.value || undefined })} placeholder="Citation URL" className={fieldClass} />
              </div>
              <div className="mt-2 grid gap-2 md:grid-cols-3">
                <CostInput label="Confidence" value={item.confidence} onChange={(confidence) => onUpdate(item.id, { confidence: Math.min(100, confidence) })} />
                <input value={item.finalRecommendation} onChange={(event) => onUpdate(item.id, { finalRecommendation: event.target.value })} placeholder="Recommendation" className={fieldClass} />
                <input value={item.complianceFit} onChange={(event) => onUpdate(item.id, { complianceFit: event.target.value })} placeholder="Compliance fit" className={fieldClass} />
              </div>
              <textarea value={item.basedOn} onChange={(event) => onUpdate(item.id, { basedOn: event.target.value })} rows={2} placeholder="Based on" className={cn(fieldClass, "mt-2 h-auto resize-none py-2")} />
              <div className="mt-2 grid gap-2 md:grid-cols-2">
                <textarea value={item.pros} onChange={(event) => onUpdate(item.id, { pros: event.target.value })} rows={3} placeholder="Pros" className={cn(fieldClass, "h-auto resize-none py-2")} />
                <textarea value={item.cons} onChange={(event) => onUpdate(item.id, { cons: event.target.value })} rows={3} placeholder="Cons" className={cn(fieldClass, "h-auto resize-none py-2")} />
                <textarea value={item.risks} onChange={(event) => onUpdate(item.id, { risks: event.target.value })} rows={3} placeholder="Risk flags" className={cn(fieldClass, "h-auto resize-none py-2")} />
                <textarea value={item.contractConstraints} onChange={(event) => onUpdate(item.id, { contractConstraints: event.target.value })} rows={3} placeholder="Contract constraints" className={cn(fieldClass, "h-auto resize-none py-2")} />
                <textarea value={item.slaNotes} onChange={(event) => onUpdate(item.id, { slaNotes: event.target.value })} rows={3} placeholder="SLA notes" className={cn(fieldClass, "h-auto resize-none py-2")} />
                <textarea value={item.recommendationRationale} onChange={(event) => onUpdate(item.id, { recommendationRationale: event.target.value })} rows={3} placeholder="Recommendation rationale" className={cn(fieldClass, "h-auto resize-none py-2")} />
              </div>
              <select value="" onChange={(event) => event.target.value && onUpdate(item.id, { relatedApiIds: Array.from(new Set([...item.relatedApiIds, event.target.value])) })} className={cn(fieldClass, "mt-2")}>
                <option value="">Link integration</option>
                {requirements.filter((api) => !item.relatedApiIds.includes(api.id)).map((api) => <option key={api.id} value={api.id}>{api.name}</option>)}
              </select>
              {(relatedApis.length > 0 || missingRelatedApiIds.length > 0) && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {relatedApis.map((api) => (
                    <button key={api.id} onClick={() => onUpdate(item.id, { relatedApiIds: item.relatedApiIds.filter((apiId) => apiId !== api.id) })} className="inline-flex items-center gap-1 rounded border border-slate-800 bg-board-950 px-2 py-1 text-[11px] text-slate-300 hover:border-danger-400/30">
                      {api.name} <X size={11} />
                    </button>
                  ))}
                  {missingRelatedApiIds.map((apiId) => (
                    <button key={apiId} onClick={() => onUpdate(item.id, { relatedApiIds: item.relatedApiIds.filter((relatedApiId) => relatedApiId !== apiId) })} className="inline-flex items-center gap-1 rounded border border-warning-300/20 bg-warning-300/10 px-2 py-1 text-[11px] text-warning-100 hover:border-danger-400/30">
                      Missing API <X size={11} />
                    </button>
                  ))}
                </div>
              )}
            </article>
          );
        }) : <EmptyState title="No research findings" body="Add a finding when pricing or provider research is available." />}
      </section>
      <aside className="space-y-3">
        <DashboardPanel title="Idea Context" icon={<Lightbulb size={14} />}>
          <ItemList
            empty="No idea context yet"
            items={ideaPreview.slice(0, 6).map((item, index) => ({
              id: `${index}-${item}`,
              title: item,
              meta: index < ideaNotes.length ? "Original Idea" : "WarMap",
            }))}
          />
        </DashboardPanel>
        <DashboardPanel title="Provider Comparisons" icon={<Table2 size={14} />}>
          <ItemList
            empty="No provider comparisons yet"
            items={providerComparisons
              .filter((provider) => provider.providerName.trim())
              .slice(0, 8)
              .map((provider) => ({
                id: `${provider.integrationId}-${provider.id}`,
                title: `${provider.providerName} for ${provider.integrationName}`,
                meta: `${provider.recommended ? "Recommended / " : ""}${formatCurrency(provider.expected)} expected`,
              }))}
          />
        </DashboardPanel>
        <DashboardPanel title="Open Questions" icon={<Search size={14} />}>
          <ItemList
            empty="No questions yet"
            items={requirements
              .filter((api) => api.status === "Needed" || api.status === "Blocked")
              .slice(0, 6)
              .map((api) => ({
                id: api.id,
                title: api.name,
                meta: `${api.status} / ${api.billingModel}`,
              }))}
          />
        </DashboardPanel>
      </aside>
    </div>
  );
}

function ApiCostsTab({
  requirements,
  onUpdate,
}: {
  requirements: ApiRequirement[];
  onUpdate: (id: string, patch: Partial<ApiRequirement>) => void;
}) {
  const totals = costTotals(requirements);
  const byProvider = Array.from(
    requirements.reduce((map, requirement) => {
      for (const provider of requirement.providerComparisons) {
        const key = provider.providerName || requirement.name;
        const current = map.get(key) ?? 0;
        map.set(key, current + provider.expected);
      }
      return map;
    }, new Map<string, number>()),
  ).sort((a, b) => b[1] - a[1]);
  const byEnvironment = apiEnvironmentNames.map((environmentName) => ({
    environmentName,
    total: requirements.reduce((sum, requirement) => {
      const environment = requirement.environments.find((item) => item.environment === environmentName);
      return sum + (environment?.expectedMonthlyCost ?? 0);
    }, 0),
  }));

  function updateProvider(requirement: ApiRequirement, providerId: string, patch: Partial<ApiProviderComparison>) {
    onUpdate(requirement.id, {
      providerComparisons: requirement.providerComparisons.map((provider) =>
        provider.id === providerId ? { ...provider, ...patch } : provider,
      ),
    });
  }

  function addProvider(requirement: ApiRequirement) {
    onUpdate(requirement.id, {
      providerComparisons: [
        ...requirement.providerComparisons,
        {
          id: `api_provider_${Date.now()}`,
          providerName: "New provider",
          billingModel: requirement.billingModel,
          freeTier: "",
          usageAssumptions: "",
          supportPlan: "",
          egressNotes: "",
          low: 0,
          expected: 0,
          high: 0,
          recommended: false,
          recommendationReason: "",
        },
      ],
    });
  }

  return (
    <div className="space-y-3">
      <section className="grid grid-cols-3 gap-3 max-md:grid-cols-1">
        <ApiMetric label="Low / mo" value={formatCurrency(totals.low)} tone="green" />
        <ApiMetric label="Expected / mo" value={formatCurrency(totals.expected)} tone="cyan" />
        <ApiMetric label="High / mo" value={formatCurrency(totals.high)} tone="amber" />
      </section>
      <div className="rounded border border-warning-300/20 bg-warning-300/10 px-3 py-2 text-xs text-warning-100">
        Monthly costs prefer provider comparisons and per-environment estimates. Legacy low, expected, and high values remain editable as fallback totals.
      </div>
      <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_320px]">
        <DashboardPanel title="Provider Cost Inputs" icon={<DollarSign size={14} />}>
          <div className="space-y-2">
            {requirements.length ? requirements.map((requirement) => (
              <div key={requirement.id} className="rounded border border-slate-800 bg-board-950/70 p-2">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-slate-200">{requirement.name}</div>
                    <div className="text-[11px] text-slate-500">{requirement.category}</div>
                  </div>
                  <ControlButton type="button" variant="ghost" onClick={() => addProvider(requirement)} className="h-8 px-2 text-xs"><Plus size={12} /> Provider</ControlButton>
                </div>
                <div className="space-y-2">
                  {requirement.providerComparisons.map((provider) => (
                    <div key={provider.id} className="grid gap-2 rounded border border-slate-800 bg-board-900/80 p-2">
                      <div className="grid gap-2 md:grid-cols-[1fr_1fr_auto]">
                        <input value={provider.providerName} onChange={(event) => updateProvider(requirement, provider.id, { providerName: event.target.value })} placeholder="Provider" className={fieldClass} />
                        <input value={provider.billingModel} onChange={(event) => updateProvider(requirement, provider.id, { billingModel: event.target.value })} placeholder="Billing model" className={fieldClass} />
                        <label className="inline-flex h-9 items-center gap-2 rounded border border-slate-800 bg-board-950 px-2 text-xs text-slate-300">
                          <input type="checkbox" checked={provider.recommended} onChange={(event) => updateProvider(requirement, provider.id, { recommended: event.target.checked })} />
                          Rec
                        </label>
                      </div>
                      <div className="grid gap-2 md:grid-cols-3">
                        <CostInput label="Low" value={provider.low} onChange={(low) => updateProvider(requirement, provider.id, { low })} />
                        <CostInput label="Expected" value={provider.expected} onChange={(expected) => updateProvider(requirement, provider.id, { expected })} />
                        <CostInput label="High" value={provider.high} onChange={(high) => updateProvider(requirement, provider.id, { high })} />
                      </div>
                      <div className="grid gap-2 md:grid-cols-2">
                        <input value={provider.pricingUrl ?? ""} onChange={(event) => updateProvider(requirement, provider.id, { pricingUrl: event.target.value || undefined })} placeholder="Pricing URL" className={fieldClass} />
                        <input value={provider.freeTier} onChange={(event) => updateProvider(requirement, provider.id, { freeTier: event.target.value })} placeholder="Free tier" className={fieldClass} />
                        <input value={provider.supportPlan} onChange={(event) => updateProvider(requirement, provider.id, { supportPlan: event.target.value })} placeholder="Support plan" className={fieldClass} />
                        <input value={provider.egressNotes} onChange={(event) => updateProvider(requirement, provider.id, { egressNotes: event.target.value })} placeholder="Egress / overage notes" className={fieldClass} />
                      </div>
                      <textarea value={provider.usageAssumptions} onChange={(event) => updateProvider(requirement, provider.id, { usageAssumptions: event.target.value })} rows={2} placeholder="Usage assumptions" className={cn(fieldClass, "h-auto resize-none py-2")} />
                      <textarea value={provider.recommendationReason} onChange={(event) => updateProvider(requirement, provider.id, { recommendationReason: event.target.value })} rows={2} placeholder="Recommendation reason" className={cn(fieldClass, "h-auto resize-none py-2")} />
                    </div>
                  ))}
                </div>
              </div>
            )) : <div className="rounded border border-dashed border-slate-800 p-3 text-xs text-slate-600">No cost inputs</div>}
          </div>
        </DashboardPanel>
        <DashboardPanel title="By Provider" icon={<GitBranch size={14} />}>
          <ItemList
            empty="No providers yet"
            items={byProvider.map(([provider, total]) => ({
              id: provider,
              title: provider,
              meta: formatCurrency(total),
            }))}
          />
        </DashboardPanel>
        <DashboardPanel title="By Environment" icon={<Server size={14} />}>
          <ItemList
            empty="No environment spend yet"
            items={byEnvironment.map(({ environmentName, total }) => ({
              id: environmentName,
              title: environmentName,
              meta: formatCurrency(total),
            }))}
          />
        </DashboardPanel>
      </div>
    </div>
  );
}

function ApiSignalsTab({
  suggestions,
  requirements,
  nodes,
  onAccept,
}: {
  suggestions: ApiRequirementSuggestion[];
  requirements: ApiRequirement[];
  nodes: WarMapNode[];
  onAccept: (suggestion: ApiRequirementSuggestion) => string;
}) {
  if (!suggestions.length) {
    return <EmptyState title="No WarMap signals" body="Relevant nodes will surface API candidates here." />;
  }

  return (
    <div className="grid gap-3 2xl:grid-cols-2">
      {suggestions.map((suggestion) => {
        const accepted = requirements.some((requirement) => sameApiRequirement(requirement, suggestion));
        const sourceNodes = nodes.filter((node) => suggestion.linkedNodeIds.includes(node.id));
        return (
          <article key={suggestion.id} className="rounded border border-slate-800 bg-board-900/70 p-3">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-100">{suggestion.name}</div>
                <div className="mt-1 flex flex-wrap gap-1">
                  <span className="rounded border border-slate-800 bg-board-950 px-2 py-1 text-[11px] text-slate-400">{suggestion.category}</span>
                  <span className="rounded border border-accent-300/20 bg-accent-300/10 px-2 py-1 text-[11px] text-accent-100">{suggestion.signalKind}</span>
                  <span className="rounded border border-special-300/20 bg-special-300/10 px-2 py-1 text-[11px] text-special-100">{suggestion.confidence}%</span>
                </div>
              </div>
              <ControlButton disabled={accepted} onClick={() => onAccept(suggestion)} className="h-9 px-3 text-xs disabled:cursor-not-allowed disabled:opacity-45">
                {accepted ? <CheckCircle2 size={13} /> : <Plus size={13} />} {accepted ? "Added" : "Accept"}
              </ControlButton>
            </div>
            <p className="mb-2 text-xs leading-5 text-slate-400">{suggestion.purpose}</p>
            <div className="rounded border border-slate-800 bg-board-950/70 p-2 text-xs text-slate-500">{suggestion.rationale}</div>
            <div className="mt-2 flex flex-wrap gap-1">
              {sourceNodes.map((node) => (
                <span key={node.id} className="rounded border border-slate-800 bg-board-950 px-2 py-1 text-[11px] text-slate-400">{node.title}</span>
              ))}
            </div>
          </article>
        );
      })}
    </div>
  );
}

function renderPrimaryDashboard({
  category,
  notes,
  tasks,
  decisions,
  activities,
  onAddTask,
  onAddDecision,
}: {
  category: NoteCategory;
  notes: { id: string; title: string; body: string; updatedAt: string; type: string }[];
  tasks: { id: string; title: string; status: string; priority: string; updatedAt: string }[];
  decisions: { id: string; title: string; summary: string; status: string; updatedAt: string }[];
  activities: { id: string; title: string; type: string; timestamp: string }[];
  onAddTask: () => void;
  onAddDecision: () => void;
}) {
  if (category === "Decisions") {
    return (
      <DashboardPanel className="col-span-3 max-lg:col-span-1" title="Decision Log" actionLabel="Decision" onAction={onAddDecision} icon={<ClipboardCheck size={14} />}>
        <ItemList empty="No decisions recorded" items={decisions.map((decision) => ({ id: decision.id, title: decision.title, meta: decision.status }))} />
      </DashboardPanel>
    );
  }

  if (category === "Bugs") {
    const highPriority = tasks.filter((task) => task.priority === "High" || task.priority === "Critical" || task.status === "Blocked");
    return (
      <DashboardPanel className="col-span-3 max-lg:col-span-1" title="Triage Queue" actionLabel="Bug task" onAction={onAddTask} icon={<AlertTriangle size={14} />}>
        <ItemList empty="No bugs in the queue" items={highPriority.map((task) => ({ id: task.id, title: task.title, meta: `${task.priority} / ${task.status}` }))} />
      </DashboardPanel>
    );
  }

  if (category === "Version History") {
    return (
      <DashboardPanel className="col-span-3 max-lg:col-span-1" title="Timeline" icon={<GitBranch size={14} />}>
        <ItemList empty="No version events yet" items={activities.map((activity) => ({ id: activity.id, title: activity.title, meta: formatDate(activity.timestamp) }))} />
      </DashboardPanel>
    );
  }

  return (
    <>
      <DashboardPanel className="col-span-2 max-lg:col-span-1" title={primaryTitleFor(category)} actionLabel="Task" onAction={onAddTask} icon={<ClipboardCheck size={14} />}>
        <ItemList empty="No tasks here yet" items={tasks.map((task) => ({ id: task.id, title: task.title, meta: `${task.priority} / ${task.status}` }))} />
      </DashboardPanel>
      <DashboardPanel title="Latest Notes" icon={<Lightbulb size={14} />}>
        <ItemList empty="No notes yet" items={notes.slice(0, 8).map((note) => ({ id: note.id, title: note.title, meta: `${note.type} / ${formatDate(note.updatedAt)}` }))} />
      </DashboardPanel>
    </>
  );
}

function primaryTitleFor(category: NoteCategory) {
  if (category === "Product Vision") return "Goals and Scope";
  if (category === "Design Notes") return "Screens and Flows";
  if (category === "Testing") return "Acceptance Checks";
  if (category === "Research") return "Open Questions";
  if (category === "APIs & Integrations") return "Integration Work";
  return "Work Queue";
}

function activityTypeFor(category: NoteCategory) {
  if (category === "Bugs") return "Bugs";
  if (category === "Research") return "Research";
  if (category === "Decisions") return "Decisions";
  if (category === "Version History") return "Versions";
  return "Notes";
}

function MetricCard({ label, value, tone }: { label: string; value: number; tone: "cyan" | "green" | "violet" }) {
  const toneClass = {
    cyan: "text-accent-100 border-accent-400/20 bg-accent-400/10",
    green: "text-success-100 border-success-400/20 bg-success-400/10",
    violet: "text-special-100 border-special-400/20 bg-special-400/10",
  }[tone];
  return (
    <div className={cn("rounded border p-3", toneClass)}>
      <div className="text-[11px] uppercase opacity-70">{label}</div>
      <div className="mt-1 text-2xl font-semibold">{value}</div>
    </div>
  );
}

function DashboardPanel({
  title,
  icon,
  children,
  className,
  actionLabel,
  onAction,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
  className?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <section className={cn("rounded border border-slate-800 bg-board-900/70 p-3", className)}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2 text-sm font-semibold text-slate-100">
          <span className="text-slate-400">{icon}</span>
          <span className="truncate">{title}</span>
        </div>
        {actionLabel && onAction && (
          <button onClick={onAction} className="inline-flex h-7 items-center gap-1 rounded border border-slate-700 px-2 text-[11px] text-slate-300 hover:border-slate-500 hover:text-slate-100">
            <Plus size={12} /> {actionLabel}
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

function ItemList({
  items,
  empty,
}: {
  items: { id: string; title: string; meta: string }[];
  empty: string;
}) {
  if (!items.length) {
    return <div className="rounded border border-dashed border-slate-800 p-3 text-xs text-slate-600">{empty}</div>;
  }
  return (
    <div className="space-y-2">
      {items.map((item) => (
        <div key={item.id} className="rounded border border-slate-800 bg-board-950/70 px-3 py-2">
          <div className="truncate text-sm text-slate-200">{item.title}</div>
          <div className="mt-1 text-[10px] uppercase text-slate-600">{item.meta}</div>
        </div>
      ))}
    </div>
  );
}

function ApiMetric({
  label,
  value,
  tone,
}: {
  label: string;
  value: string | number;
  tone: "cyan" | "green" | "amber" | "violet";
}) {
  const toneClass = {
    cyan: "border-accent-400/20 bg-accent-400/10 text-accent-100",
    green: "border-success-400/20 bg-success-400/10 text-success-100",
    amber: "border-warning-300/20 bg-warning-300/10 text-warning-100",
    violet: "border-special-300/20 bg-special-300/10 text-special-100",
  }[tone];
  return (
    <div className={cn("rounded border p-3", toneClass)}>
      <div className="text-[11px] uppercase opacity-70">{label}</div>
      <div className="mt-1 text-2xl font-semibold">{value}</div>
    </div>
  );
}

function CostInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="grid gap-1">
      <span className="text-[10px] uppercase text-slate-600">{label}</span>
      <input
        type="number"
        min={0}
        value={Number.isFinite(value) ? value : 0}
        onChange={(event) => onChange(parseCostValue(event.target.value))}
        className={fieldClass}
      />
    </label>
  );
}

function StatusPill({ status }: { status: ApiRequirementStatus }) {
  const className = {
    Needed: "border-accent-300/20 bg-accent-300/10 text-accent-100",
    Obtained: "border-special-300/20 bg-special-300/10 text-special-100",
    Configured: "border-success-300/20 bg-success-300/10 text-success-100",
    Blocked: "border-danger-300/20 bg-danger-300/10 text-danger-100",
  }[status];
  return <span className={cn("rounded border px-2 py-1 text-[11px]", className)}>{status}</span>;
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded border border-dashed border-slate-800 bg-board-900/40 p-5 text-center">
      <div className="text-sm font-semibold text-slate-200">{title}</div>
      <div className="mt-1 text-xs text-slate-500">{body}</div>
    </div>
  );
}

function parseCostValue(value: string) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

function costTotals(requirements: ApiRequirement[]) {
  return requirements.reduce(
    (totals, requirement) => {
      const estimate = integrationCostEstimate(requirement);
      return {
        low: totals.low + estimate.low,
        expected: totals.expected + estimate.expected,
        high: totals.high + estimate.high,
      };
    },
    { ...emptyCost },
  );
}

function integrationCostEstimate(requirement: ApiRequirement) {
  const recommended = requirement.providerComparisons.find((provider) => provider.recommended);
  const fallback = requirement.providerComparisons.find((provider) => provider.providerName.trim()) ?? requirement.providerComparisons[0];
  if (recommended || fallback) {
    const provider = recommended ?? fallback;
    return { low: provider.low, expected: provider.expected, high: provider.high };
  }
  return requirement.estimatedMonthlyCost;
}

function integrationExpectedCost(requirement: ApiRequirement) {
  return integrationCostEstimate(requirement).expected;
}

function hasMissingSecret(requirement: ApiRequirement) {
  return requirement.environments.some(
    (environment) =>
      environment.secretStatus === "Missing" &&
      environment.configStatus !== "Not needed",
  );
}

function isProductionReady(requirement: ApiRequirement) {
  const production = requirement.environments.find((environment) => environment.environment === "Production");
  return (
    requirement.status === "Configured" &&
    production?.configStatus === "Configured" &&
    production.secretStatus === "Present" &&
    (production.healthStatus === "Healthy" || requirement.operationalStatus === "Healthy")
  );
}

function integrationMetrics(requirements: ApiRequirement[]) {
  return requirements.reduce(
    (metrics, requirement) => ({
      productionReady: metrics.productionReady + (isProductionReady(requirement) ? 1 : 0),
      missingSecrets: metrics.missingSecrets + (hasMissingSecret(requirement) ? 1 : 0),
      unresearched: metrics.unresearched + (!requirement.researchedAt ? 1 : 0),
      unowned: metrics.unowned + (!requirement.ownerRoleId ? 1 : 0),
      blocked: metrics.blocked + (requirement.status === "Blocked" ? 1 : 0),
    }),
    { productionReady: 0, missingSecrets: 0, unresearched: 0, unowned: 0, blocked: 0 },
  );
}

function isStale(timestamp?: string) {
  if (!timestamp) return false;
  const time = Date.parse(timestamp);
  if (!Number.isFinite(time)) return true;
  return Date.now() - time > 30 * 24 * 60 * 60 * 1000;
}

function healthBadgeClass(status: ApiHealthStatus) {
  if (status === "Healthy") return "border-success-300/20 bg-success-300/10 text-success-100";
  if (status === "Degraded" || status === "Rate-limited") return "border-warning-300/20 bg-warning-300/10 text-warning-100";
  if (status === "Failing") return "border-danger-300/20 bg-danger-300/10 text-danger-100";
  return "border-slate-700 bg-board-950 text-slate-400";
}

function healthTextClass(status: ApiHealthStatus) {
  if (status === "Healthy") return "text-success-200";
  if (status === "Degraded" || status === "Rate-limited") return "text-warning-200";
  if (status === "Failing") return "text-danger-200";
  return "text-slate-400";
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function sameApiRequirement(requirement: ApiRequirement, suggestion: ApiRequirementSuggestion) {
  return (
    requirement.name.trim().toLowerCase() === suggestion.name.trim().toLowerCase() ||
    (requirement.category.trim().toLowerCase() === suggestion.category.trim().toLowerCase() &&
      requirement.linkedNodeIds.some((nodeId) => suggestion.linkedNodeIds.includes(nodeId)))
  );
}

function classifySignal(ruleId: string, confidence: number, matchCount: number): ApiRequirementSuggestion["signalKind"] {
  if (["auth", "payments", "database", "llm"].includes(ruleId) || confidence >= 82) return "Required dependency";
  if (matchCount === 1 && confidence < 66) return "Possible";
  return "Provider choice";
}

const apiSignalRules: Array<
  Omit<ApiRequirementSuggestion, "id" | "linkedNodeIds" | "confidence" | "rationale" | "signalKind"> & {
    id: string;
    keywords: string[];
  }
> = [
  {
    id: "auth",
    name: "Authentication provider",
    purpose: "User identity, login, account security, and OAuth flows.",
    category: "Auth",
    keyName: "AUTH_PROVIDER_API_KEY",
    authType: "OAuth",
    priority: "High",
    billingModel: "Monthly active users",
    estimatedMonthlyCost: { low: 0, expected: 25, high: 120 },
    keywords: ["auth", "authentication", "login", "identity", "oauth", "sso", "account", "user"],
  },
  {
    id: "payments",
    name: "Payment processor",
    purpose: "Checkout, subscriptions, invoices, and payment events.",
    category: "Payments",
    keyName: "PAYMENT_API_KEY",
    authType: "API key",
    priority: "High",
    billingModel: "Transaction percentage",
    estimatedMonthlyCost: { low: 0, expected: 50, high: 250 },
    keywords: ["payment", "payments", "stripe", "billing", "checkout", "subscription", "invoice"],
  },
  {
    id: "email",
    name: "Transactional email",
    purpose: "Account emails, invites, receipts, alerts, and lifecycle messages.",
    category: "Messaging",
    keyName: "EMAIL_API_KEY",
    authType: "API key",
    priority: "Medium",
    billingModel: "Email volume",
    estimatedMonthlyCost: { low: 0, expected: 20, high: 100 },
    keywords: ["email", "mail", "invite", "receipt", "transactional", "newsletter"],
  },
  {
    id: "storage",
    name: "Object storage",
    purpose: "File uploads, generated assets, exports, and durable media storage.",
    category: "Storage",
    keyName: "STORAGE_ACCESS_KEY",
    authType: "Service account",
    priority: "Medium",
    billingModel: "Storage and bandwidth",
    estimatedMonthlyCost: { low: 5, expected: 35, high: 180 },
    keywords: ["storage", "upload", "file", "asset", "export", "blob"],
  },
  {
    id: "maps",
    name: "Maps and geocoding",
    purpose: "Location search, maps, addresses, routes, and geo enrichment.",
    category: "Location",
    keyName: "MAPS_API_KEY",
    authType: "API key",
    priority: "Low",
    billingModel: "Map loads and geocodes",
    estimatedMonthlyCost: { low: 0, expected: 30, high: 200 },
    keywords: ["map", "maps", "geocode", "location", "address", "route", "gps"],
  },
  {
    id: "llm",
    name: "LLM provider",
    purpose: "AI text generation, agent suggestions, summaries, and project reasoning.",
    category: "AI",
    keyName: "AI_PROVIDER_API_KEY",
    authType: "Bearer token",
    priority: "High",
    billingModel: "Token usage",
    estimatedMonthlyCost: { low: 20, expected: 150, high: 700 },
    keywords: ["llm", "ai", "agent", "chat", "gpt", "model", "prompt"],
  },
  {
    id: "search",
    name: "Search provider",
    purpose: "Full-text, vector, semantic, or indexed search experiences.",
    category: "Search",
    keyName: "SEARCH_API_KEY",
    authType: "API key",
    priority: "Medium",
    billingModel: "Records and queries",
    estimatedMonthlyCost: { low: 0, expected: 75, high: 350 },
    keywords: ["search", "index", "semantic", "vector", "query", "retrieval"],
  },
  {
    id: "analytics",
    name: "Analytics provider",
    purpose: "Product analytics, events, funnels, and dashboard usage insight.",
    category: "Analytics",
    keyName: "ANALYTICS_API_KEY",
    authType: "API key",
    priority: "Low",
    billingModel: "Tracked users and events",
    estimatedMonthlyCost: { low: 0, expected: 40, high: 180 },
    keywords: ["analytics", "event", "funnel", "metric", "telemetry", "tracking"],
  },
  {
    id: "notifications",
    name: "Notification service",
    purpose: "Push, SMS, webhook, or realtime notifications.",
    category: "Messaging",
    keyName: "NOTIFICATION_API_KEY",
    authType: "API key",
    priority: "Medium",
    billingModel: "Messages sent",
    estimatedMonthlyCost: { low: 0, expected: 35, high: 180 },
    keywords: ["notification", "notifications", "push", "sms", "alert", "webhook", "realtime"],
  },
  {
    id: "media",
    name: "Media processing",
    purpose: "Image/video upload, transformation, optimization, and delivery.",
    category: "Media",
    keyName: "MEDIA_API_KEY",
    authType: "API key",
    priority: "Low",
    billingModel: "Transformations and bandwidth",
    estimatedMonthlyCost: { low: 0, expected: 45, high: 240 },
    keywords: ["media", "image", "video", "thumbnail", "transcode", "cdn"],
  },
  {
    id: "ocr",
    name: "OCR provider",
    purpose: "Document intelligence, screenshots, forms, and image text extraction.",
    category: "AI",
    keyName: "OCR_API_KEY",
    authType: "API key",
    priority: "Medium",
    billingModel: "Pages processed",
    estimatedMonthlyCost: { low: 0, expected: 60, high: 300 },
    keywords: ["ocr", "document", "scan", "extract", "invoice", "form"],
  },
  {
    id: "speech",
    name: "Speech provider",
    purpose: "Speech-to-text, text-to-speech, calls, dictation, and transcripts.",
    category: "AI",
    keyName: "SPEECH_API_KEY",
    authType: "API key",
    priority: "Low",
    billingModel: "Audio minutes",
    estimatedMonthlyCost: { low: 0, expected: 50, high: 260 },
    keywords: ["speech", "voice", "audio", "transcript", "dictation", "tts"],
  },
  {
    id: "calendar",
    name: "Calendar provider",
    purpose: "Scheduling, availability, reminders, and calendar sync.",
    category: "Productivity",
    keyName: "CALENDAR_API_KEY",
    authType: "OAuth",
    priority: "Low",
    billingModel: "Connected accounts",
    estimatedMonthlyCost: { low: 0, expected: 15, high: 80 },
    keywords: ["calendar", "schedule", "meeting", "availability", "reminder"],
  },
  {
    id: "database",
    name: "Managed database",
    purpose: "Hosted persistence for app records, user data, and operational state.",
    category: "Database",
    keyName: "DATABASE_URL",
    authType: "Service account",
    priority: "High",
    billingModel: "Instance and storage",
    estimatedMonthlyCost: { low: 10, expected: 80, high: 400 },
    keywords: ["database", "postgres", "sql", "nosql", "persistence", "schema"],
  },
];

function inferApiSuggestions(
  nodes: WarMapNode[],
  notes: Note[],
  existingRequirements: ApiRequirement[],
): ApiRequirementSuggestion[] {
  const nodeText = nodes.map((node) => {
    const linkedNotes = notes
      .filter((note) => note.linkedNodeIds.includes(node.id) || node.linkedNoteIds.includes(note.id))
      .map((note) => `${note.title} ${note.body} ${note.tags.join(" ")}`)
      .join(" ");
    return {
      node,
      text: `${node.title} ${node.description} ${node.category} ${node.comments} ${linkedNotes}`.toLowerCase(),
    };
  });

  return apiSignalRules
    .map((rule) => {
      const matches = nodeText
        .map(({ node, text }) => ({
          node,
          count: countKeywordHits(text, rule.keywords),
        }))
        .filter((match) => match.count > 0);
      if (!matches.length) return undefined;

      const keywordHits = matches.reduce((sum, match) => sum + match.count, 0);
      const confidence = Math.min(96, 48 + keywordHits * 8 + matches.length * 5);
      const sourceTitles = matches.slice(0, 4).map((match) => match.node.title).join(", ");
      const suggestion: ApiRequirementSuggestion = {
        id: `signal_${rule.id}`,
        name: rule.name,
        purpose: rule.purpose,
        category: rule.category,
        keyName: rule.keyName,
        authType: rule.authType,
        priority: rule.priority,
        confidence,
        signalKind: classifySignal(rule.id, confidence, matches.length),
        linkedNodeIds: matches.map((match) => match.node.id),
        rationale: `${keywordHits} signal${keywordHits === 1 ? "" : "s"} across ${matches.length} node${matches.length === 1 ? "" : "s"}: ${sourceTitles}.`,
        billingModel: rule.billingModel,
        estimatedMonthlyCost: rule.estimatedMonthlyCost,
      };
      return existingRequirements.some((requirement) => sameApiRequirement(requirement, suggestion))
        ? { ...suggestion, confidence: Math.max(suggestion.confidence, 80) }
        : suggestion;
    })
    .filter((suggestion): suggestion is ApiRequirementSuggestion => Boolean(suggestion))
    .sort((a, b) => b.confidence - a.confidence);
}

function countKeywordHits(text: string, keywords: string[]) {
  return keywords.filter((keyword) => keywordPattern(keyword).test(text)).length;
}

function keywordPattern(keyword: string) {
  const escaped = keyword
    .toLowerCase()
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace(/\s+/g, "\\s+");
  return new RegExp(`\\b${escaped}\\b`);
}
