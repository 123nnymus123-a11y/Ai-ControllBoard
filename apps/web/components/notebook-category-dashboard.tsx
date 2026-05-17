"use client";

import {
  AlertTriangle,
  ArrowLeft,
  Bot,
  CheckCircle2,
  Clock3,
  ClipboardCheck,
  DollarSign,
  FileSearch,
  GitBranch,
  KeyRound,
  Lightbulb,
  Link2,
  Plus,
  Search,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import type { FormEvent, ReactNode } from "react";
import { useMemo, useState } from "react";
import { categoryIcons } from "@/components/icons";
import { ControlButton } from "@/components/control-button";
import { useWarRoomStore } from "@/lib/store";
import {
  apiAuthTypes,
  apiRequirementStatuses,
  apiSourceTypes,
  priorities,
  type ApiAuthType,
  type ApiRequirement,
  type ApiRequirementSuggestion,
  type ApiRequirementStatus,
  type ApiResearchItem,
  type ApiSourceType,
  type Note,
  type NoteCategory,
  type Priority,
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

const fieldClass = "h-9 min-w-0 rounded border border-slate-800 bg-board-950 px-2 text-xs text-slate-300 outline-none placeholder:text-slate-600 focus:border-cyan-400/40";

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
      <div className="flex items-center justify-between gap-3">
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
        <div className="flex items-center gap-2">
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
  const categoryNotes = notes.filter((note) => note.category === category);
  const categoryTasks = tasks.filter((task) => task.category === category || task.category === category.replace(" Notes", ""));
  const linkedNodeIds = new Set(categoryNotes.flatMap((note) => note.linkedNodeIds));
  const linkedNodes = nodes.filter((node) => linkedNodeIds.has(node.id) || node.targetCategory === category);
  const recentActivities = activities
    .filter((activity) => activity.description.includes(category) || activity.type === activityTypeFor(category))
    .slice(0, 8);

  if (category === "APIs & Integrations") {
    return <ApiIntegrationsDashboard notes={notes} nodes={nodes} />;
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

type ApiDashboardTab = "keys" | "research" | "costs" | "signals";

const apiTabs: Array<{ id: ApiDashboardTab; label: string; icon: ReactNode }> = [
  { id: "keys", label: "API Keys", icon: <KeyRound size={14} /> },
  { id: "research", label: "Research", icon: <FileSearch size={14} /> },
  { id: "costs", label: "Costs", icon: <DollarSign size={14} /> },
  { id: "signals", label: "WarMap Signals", icon: <Wand2 size={14} /> },
];

const emptyCost = { low: 0, expected: 0, high: 0 };

function ApiIntegrationsDashboard({ notes, nodes }: { notes: Note[]; nodes: WarMapNode[] }) {
  const [activeTab, setActiveTab] = useState<ApiDashboardTab>("keys");
  const [showApiForm, setShowApiForm] = useState(false);
  const activeWarMapViewId = useWarRoomStore((state) => state.activeWarMapViewId);
  const apiRequirements = useWarRoomStore((state) => state.apiRequirements);
  const apiResearchItems = useWarRoomStore((state) => state.apiResearchItems);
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
  const configuredCount = apiRequirements.filter((item) => item.status === "Configured").length;
  const blockedCount = apiRequirements.filter((item) => item.status === "Blocked").length;

  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-3">
      <section className="mb-3 grid grid-cols-4 gap-3 max-xl:grid-cols-2 max-sm:grid-cols-1">
        <ApiMetric label="Tracked APIs" value={apiRequirements.length} tone="cyan" />
        <ApiMetric label="Configured" value={configuredCount} tone="green" />
        <ApiMetric label="Blocked" value={blockedCount} tone="amber" />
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
                  ? "border-cyan-400/30 bg-cyan-400/10 text-cyan-100"
                  : "border-slate-800 bg-board-950/70 text-slate-400 hover:border-slate-600 hover:text-slate-100",
              )}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
        <ControlButton onClick={() => setShowApiForm((open) => !open)}>
          <Plus size={14} /> API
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
    <form onSubmit={submit} className="mb-3 rounded border border-cyan-400/20 bg-cyan-400/5 p-3">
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
  onUpdate,
  onDelete,
  onLinkNode,
  onUnlinkNode,
}: {
  requirements: ApiRequirement[];
  nodes: WarMapNode[];
  onUpdate: (id: string, patch: Partial<ApiRequirement>) => void;
  onDelete: (id: string) => void;
  onLinkNode: (apiId: string, nodeId: string) => void;
  onUnlinkNode: (apiId: string, nodeId: string) => void;
}) {
  if (!requirements.length) {
    return <EmptyState title="No API keys tracked" body="Add one manually or accept a WarMap signal." />;
  }

  return (
    <div className="grid gap-3 2xl:grid-cols-2">
      {requirements.map((requirement) => (
        <ApiRequirementCard
          key={requirement.id}
          requirement={requirement}
          nodes={nodes}
          onUpdate={onUpdate}
          onDelete={onDelete}
          onLinkNode={onLinkNode}
          onUnlinkNode={onUnlinkNode}
        />
      ))}
    </div>
  );
}

function ApiRequirementCard({
  requirement,
  nodes,
  onUpdate,
  onDelete,
  onLinkNode,
  onUnlinkNode,
}: {
  requirement: ApiRequirement;
  nodes: WarMapNode[];
  onUpdate: (id: string, patch: Partial<ApiRequirement>) => void;
  onDelete: (id: string) => void;
  onLinkNode: (apiId: string, nodeId: string) => void;
  onUnlinkNode: (apiId: string, nodeId: string) => void;
}) {
  const nodesById = new Map(nodes.map((node) => [node.id, node]));
  const linkedNodes = requirement.linkedNodeIds
    .map((nodeId) => nodesById.get(nodeId))
    .filter((node): node is WarMapNode => Boolean(node));
  const missingLinkedNodeIds = requirement.linkedNodeIds.filter((nodeId) => !nodesById.has(nodeId));
  const candidateNodes = nodes.filter((node) => !requirement.linkedNodeIds.includes(node.id));

  return (
    <article className="rounded border border-slate-800 bg-board-900/70 p-3">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <input value={requirement.name} onChange={(event) => onUpdate(requirement.id, { name: event.target.value })} className="w-full bg-transparent text-base font-semibold text-slate-100 outline-none" />
          <div className="mt-1 flex flex-wrap gap-1">
            <StatusPill status={requirement.status} />
            <span className="rounded border border-slate-800 bg-board-950 px-2 py-1 text-[11px] text-slate-400">{requirement.priority}</span>
            <span className="inline-flex items-center gap-1 rounded border border-violet-300/20 bg-violet-300/10 px-2 py-1 text-[11px] text-violet-100"><Bot size={11} /> {requirement.confidence}%</span>
          </div>
        </div>
        <button onClick={() => onDelete(requirement.id)} className="rounded border border-slate-800 p-2 text-slate-500 hover:border-red-400/40 hover:text-red-200" title="Delete API requirement">
          <Trash2 size={14} />
        </button>
      </div>

      <textarea value={requirement.purpose} onChange={(event) => onUpdate(requirement.id, { purpose: event.target.value })} rows={2} placeholder="Purpose" className={cn(fieldClass, "mb-2 h-auto resize-none py-2")} />
      <div className="grid gap-2 md:grid-cols-3">
        <input value={requirement.category} onChange={(event) => onUpdate(requirement.id, { category: event.target.value })} className={fieldClass} />
        <input value={requirement.keyName} onChange={(event) => onUpdate(requirement.id, { keyName: event.target.value })} placeholder="ENV key" className={fieldClass} />
        <select value={requirement.status} onChange={(event) => onUpdate(requirement.id, { status: event.target.value as ApiRequirementStatus })} className={fieldClass}>
          {apiRequirementStatuses.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select value={requirement.authType} onChange={(event) => onUpdate(requirement.id, { authType: event.target.value as ApiAuthType })} className={fieldClass}>
          {apiAuthTypes.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select value={requirement.priority} onChange={(event) => onUpdate(requirement.id, { priority: event.target.value as Priority })} className={fieldClass}>
          {priorities.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select value={requirement.sourceType} onChange={(event) => onUpdate(requirement.id, { sourceType: event.target.value as ApiSourceType })} className={fieldClass}>
          {apiSourceTypes.map((item) => <option key={item}>{item}</option>)}
        </select>
      </div>

      <div className="mt-2 grid gap-2 md:grid-cols-[1fr_110px_110px_110px]">
        <input value={requirement.billingModel} onChange={(event) => onUpdate(requirement.id, { billingModel: event.target.value })} className={fieldClass} />
        <CostInput label="Low" value={requirement.estimatedMonthlyCost.low} onChange={(low) => onUpdate(requirement.id, { estimatedMonthlyCost: { ...requirement.estimatedMonthlyCost, low } })} />
        <CostInput label="Expected" value={requirement.estimatedMonthlyCost.expected} onChange={(expected) => onUpdate(requirement.id, { estimatedMonthlyCost: { ...requirement.estimatedMonthlyCost, expected } })} />
        <CostInput label="High" value={requirement.estimatedMonthlyCost.high} onChange={(high) => onUpdate(requirement.id, { estimatedMonthlyCost: { ...requirement.estimatedMonthlyCost, high } })} />
      </div>

      <textarea value={requirement.notes} onChange={(event) => onUpdate(requirement.id, { notes: event.target.value })} rows={2} placeholder="Notes" className={cn(fieldClass, "mt-2 h-auto resize-none py-2")} />

      <div className="mt-2 grid gap-2 md:grid-cols-[minmax(0,1fr)_170px_auto_auto]">
        <input
          value={requirement.citationUrl ?? ""}
          onChange={(event) => onUpdate(requirement.id, { citationUrl: event.target.value || undefined })}
          placeholder="Citation URL"
          className={fieldClass}
        />
        <div className="rounded border border-slate-800 bg-board-950 px-2 py-1">
          <div className="text-[10px] uppercase text-slate-600">Researched</div>
          <div className="truncate text-xs text-slate-300">{requirement.researchedAt ? formatDate(requirement.researchedAt) : "Not stamped"}</div>
        </div>
        <ControlButton type="button" variant="ghost" onClick={() => onUpdate(requirement.id, { researchedAt: nowIso() })} className="h-9 px-3 text-xs">
          <Clock3 size={13} /> Stamp
        </ControlButton>
        <ControlButton type="button" variant="ghost" onClick={() => onUpdate(requirement.id, { researchedAt: undefined })} className="h-9 px-3 text-xs" title="Clear research timestamp">
          <X size={13} />
        </ControlButton>
      </div>

      <div className="mt-3 rounded border border-slate-800 bg-board-950/60 p-2">
        <div className="mb-2 flex items-center gap-2 text-[11px] uppercase text-slate-500"><Link2 size={12} /> Linked nodes</div>
        <select value="" onChange={(event) => event.target.value && onLinkNode(requirement.id, event.target.value)} className={fieldClass}>
          <option value="">Link node</option>
          {candidateNodes.map((node) => <option key={node.id} value={node.id}>{node.title}</option>)}
        </select>
        <div className="mt-2 flex flex-wrap gap-1">
          {linkedNodes.length || missingLinkedNodeIds.length ? linkedNodes.map((node) => (
            <button key={node.id} onClick={() => onUnlinkNode(requirement.id, node.id)} className="inline-flex items-center gap-1 rounded border border-slate-800 bg-board-900 px-2 py-1 text-[11px] text-slate-300 hover:border-red-400/30">
              {node.title} <X size={11} />
            </button>
          )) : <span className="text-[11px] text-slate-600">No linked nodes</span>}
          {missingLinkedNodeIds.map((nodeId) => (
            <button key={nodeId} onClick={() => onUnlinkNode(requirement.id, nodeId)} className="inline-flex items-center gap-1 rounded border border-amber-300/20 bg-amber-300/10 px-2 py-1 text-[11px] text-amber-100 hover:border-red-400/30">
              Missing node <X size={11} />
            </button>
          ))}
        </div>
      </div>
    </article>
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

  return (
    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_320px]">
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="text-sm font-semibold text-slate-100">Agent Research</div>
          <ControlButton onClick={() => onAdd({ title: "API research finding" })} className="h-9 px-3 text-xs"><Plus size={13} /> Finding</ControlButton>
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
                <button onClick={() => onDelete(item.id)} className="rounded border border-slate-800 p-2 text-slate-500 hover:border-red-400/40 hover:text-red-200" title="Delete research item"><Trash2 size={13} /></button>
              </div>
              <textarea value={item.summary} onChange={(event) => onUpdate(item.id, { summary: event.target.value })} rows={4} placeholder="Finding summary" className={cn(fieldClass, "h-auto resize-none py-2")} />
              <div className="mt-2 grid gap-2 md:grid-cols-3">
                <input value={item.source} onChange={(event) => onUpdate(item.id, { source: event.target.value })} placeholder="Source" className={fieldClass} />
                <input value={item.citationUrl ?? ""} onChange={(event) => onUpdate(item.id, { citationUrl: event.target.value || undefined })} placeholder="Citation URL" className={fieldClass} />
                <CostInput label="Confidence" value={item.confidence} onChange={(confidence) => onUpdate(item.id, { confidence: Math.min(100, confidence) })} />
              </div>
              <textarea value={item.basedOn} onChange={(event) => onUpdate(item.id, { basedOn: event.target.value })} rows={2} placeholder="Based on" className={cn(fieldClass, "mt-2 h-auto resize-none py-2")} />
              <select value="" onChange={(event) => event.target.value && onUpdate(item.id, { relatedApiIds: Array.from(new Set([...item.relatedApiIds, event.target.value])) })} className={cn(fieldClass, "mt-2")}>
                <option value="">Link API</option>
                {requirements.filter((api) => !item.relatedApiIds.includes(api.id)).map((api) => <option key={api.id} value={api.id}>{api.name}</option>)}
              </select>
              {(relatedApis.length > 0 || missingRelatedApiIds.length > 0) && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {relatedApis.map((api) => (
                    <button key={api.id} onClick={() => onUpdate(item.id, { relatedApiIds: item.relatedApiIds.filter((apiId) => apiId !== api.id) })} className="inline-flex items-center gap-1 rounded border border-slate-800 bg-board-950 px-2 py-1 text-[11px] text-slate-300 hover:border-red-400/30">
                      {api.name} <X size={11} />
                    </button>
                  ))}
                  {missingRelatedApiIds.map((apiId) => (
                    <button key={apiId} onClick={() => onUpdate(item.id, { relatedApiIds: item.relatedApiIds.filter((relatedApiId) => relatedApiId !== apiId) })} className="inline-flex items-center gap-1 rounded border border-amber-300/20 bg-amber-300/10 px-2 py-1 text-[11px] text-amber-100 hover:border-red-400/30">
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
  const byCategory = Array.from(
    requirements.reduce((map, requirement) => {
      const current = map.get(requirement.category) ?? 0;
      map.set(requirement.category, current + requirement.estimatedMonthlyCost.expected);
      return map;
    }, new Map<string, number>()),
  ).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-3">
      <section className="grid grid-cols-3 gap-3 max-md:grid-cols-1">
        <ApiMetric label="Low / mo" value={formatCurrency(totals.low)} tone="green" />
        <ApiMetric label="Expected / mo" value={formatCurrency(totals.expected)} tone="cyan" />
        <ApiMetric label="High / mo" value={formatCurrency(totals.high)} tone="amber" />
      </section>
      <div className="rounded border border-amber-300/20 bg-amber-300/10 px-3 py-2 text-xs text-amber-100">
        Monthly costs are editable estimates.
      </div>
      <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_320px]">
        <DashboardPanel title="Cost Inputs" icon={<DollarSign size={14} />}>
          <div className="space-y-2">
            {requirements.length ? requirements.map((requirement) => (
              <div key={requirement.id} className="grid gap-2 rounded border border-slate-800 bg-board-950/70 p-2 md:grid-cols-[1fr_96px_96px_96px]">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-slate-200">{requirement.name}</div>
                  <input value={requirement.billingModel} onChange={(event) => onUpdate(requirement.id, { billingModel: event.target.value })} className="mt-1 w-full bg-transparent text-[11px] text-slate-500 outline-none" />
                </div>
                <CostInput label="Low" value={requirement.estimatedMonthlyCost.low} onChange={(low) => onUpdate(requirement.id, { estimatedMonthlyCost: { ...requirement.estimatedMonthlyCost, low } })} />
                <CostInput label="Expected" value={requirement.estimatedMonthlyCost.expected} onChange={(expected) => onUpdate(requirement.id, { estimatedMonthlyCost: { ...requirement.estimatedMonthlyCost, expected } })} />
                <CostInput label="High" value={requirement.estimatedMonthlyCost.high} onChange={(high) => onUpdate(requirement.id, { estimatedMonthlyCost: { ...requirement.estimatedMonthlyCost, high } })} />
              </div>
            )) : <div className="rounded border border-dashed border-slate-800 p-3 text-xs text-slate-600">No cost inputs</div>}
          </div>
        </DashboardPanel>
        <DashboardPanel title="By Category" icon={<GitBranch size={14} />}>
          <ItemList
            empty="No categories yet"
            items={byCategory.map(([category, total]) => ({
              id: category,
              title: category,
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
                  <span className="rounded border border-violet-300/20 bg-violet-300/10 px-2 py-1 text-[11px] text-violet-100">{suggestion.confidence}%</span>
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
    cyan: "text-cyan-100 border-cyan-400/20 bg-cyan-400/10",
    green: "text-emerald-100 border-emerald-400/20 bg-emerald-400/10",
    violet: "text-violet-100 border-violet-400/20 bg-violet-400/10",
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
          <button onClick={onAction} className="inline-flex h-7 items-center gap-1 rounded border border-slate-700 px-2 text-[11px] text-slate-300 hover:border-slate-500 hover:text-white">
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
    cyan: "border-cyan-400/20 bg-cyan-400/10 text-cyan-100",
    green: "border-emerald-400/20 bg-emerald-400/10 text-emerald-100",
    amber: "border-amber-300/20 bg-amber-300/10 text-amber-100",
    violet: "border-violet-300/20 bg-violet-300/10 text-violet-100",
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
    Needed: "border-cyan-300/20 bg-cyan-300/10 text-cyan-100",
    Obtained: "border-violet-300/20 bg-violet-300/10 text-violet-100",
    Configured: "border-emerald-300/20 bg-emerald-300/10 text-emerald-100",
    Blocked: "border-red-300/20 bg-red-300/10 text-red-100",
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
    (totals, requirement) => ({
      low: totals.low + requirement.estimatedMonthlyCost.low,
      expected: totals.expected + requirement.estimatedMonthlyCost.expected,
      high: totals.high + requirement.estimatedMonthlyCost.high,
    }),
    { ...emptyCost },
  );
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

const apiSignalRules: Array<
  Omit<ApiRequirementSuggestion, "id" | "linkedNodeIds" | "confidence" | "rationale"> & {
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
