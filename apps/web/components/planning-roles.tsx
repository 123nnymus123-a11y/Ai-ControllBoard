"use client";

import {
  AlertTriangle,
  Bot,
  Circle,
  ClipboardCheck,
  FileText,
  ListFilter,
  Maximize2,
  Minimize2,
  Plus,
  Search,
  ShieldAlert,
  X,
} from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import { ControlButton } from "@/components/control-button";
import {
  priorities,
  riskLevels,
  taskEstimates,
  taskStatuses,
  type PlanningRole,
  type Priority,
  type RiskLevel,
  type Task,
  type TaskEstimate,
  type TaskStatus,
  type WarMapNode,
} from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";
import { useWarRoomStore } from "@/lib/store";

type Props = {
  mode?: "compact" | "expanded";
};

type ReadinessFilter = "All" | "Ready" | "Needs packet";
type HealthLabel =
  | "Healthy"
  | "Watch"
  | "Blocked"
  | "Overloaded"
  | "Underspecified";

const roleStatuses = ["Idle", "Queued", "Active", "Blocked"] as const;
const readinessFilters: ReadinessFilter[] = ["All", "Ready", "Needs packet"];

type Health = {
  score: number;
  label: HealthLabel;
  blockers: number;
  ready: number;
  wip: number;
  stale: number;
  underspecified: number;
  progress: number;
};

export function PlanningRoles({ mode = "compact" }: Props) {
  const roles = useWarRoomStore((state) => state.roles);
  const tasks = useWarRoomStore((state) => state.tasks);
  const nodes = useWarRoomStore((state) => state.nodes);
  const notes = useWarRoomStore((state) => state.notes);
  const selectedNodeId = useWarRoomStore((state) => state.selectedNodeId);
  const addTask = useWarRoomStore((state) => state.addTask);
  const updateTask = useWarRoomStore((state) => state.updateTask);
  const updateRole = useWarRoomStore((state) => state.updateRole);
  const moveTask = useWarRoomStore((state) => state.moveTask);
  const setTaskAgentPacket = useWarRoomStore((state) => state.setTaskAgentPacket);
  const markTaskBlocked = useWarRoomStore((state) => state.markTaskBlocked);
  const markTaskAgentReady = useWarRoomStore((state) => state.markTaskAgentReady);
  const hidePanel = useWarRoomStore((state) => state.hidePanel);
  const setExpandedPanel = useWarRoomStore((state) => state.setExpandedPanel);
  const setFullscreenPanel = useWarRoomStore((state) => state.setFullscreenPanel);

  const [selectedRoleId, setSelectedRoleId] = useState(roles[0]?.id);
  const [selectedTaskId, setSelectedTaskId] = useState<string>();
  const [roleFilter, setRoleFilter] = useState<string>(roles[0]?.id ?? "all");
  const [priorityFilter, setPriorityFilter] = useState<Priority | "All">("All");
  const [readinessFilter, setReadinessFilter] = useState<ReadinessFilter>("All");
  const [blockedOnly, setBlockedOnly] = useState(false);
  const [search, setSearch] = useState("");

  const healthByRole = useMemo(
    () =>
      new Map(
        roles.map((role) => [
          role.id,
          getWorkstreamHealth(role, tasks.filter((task) => task.assignedRoleId === role.id)),
        ]),
      ),
    [roles, tasks],
  );

  const selectedRole = roles.find((role) => role.id === selectedRoleId) ?? roles[0];
  const selectedTask = tasks.find((task) => task.id === selectedTaskId);
  const selectedNode = nodes.find((node) => node.id === selectedNodeId);
  const linkedNode = selectedTask?.linkedNodeId
    ? nodes.find((node) => node.id === selectedTask.linkedNodeId)
    : undefined;
  const linkedNotes = selectedTask
    ? notes.filter((note) => selectedTask.linkedNoteIds.includes(note.id))
    : [];

  const filteredTasks = useMemo(() => {
    const term = search.trim().toLowerCase();
    return tasks
      .filter((task) => roleFilter === "all" || task.assignedRoleId === roleFilter)
      .filter((task) => priorityFilter === "All" || task.priority === priorityFilter)
      .filter((task) => {
        if (readinessFilter === "Ready") return task.agentReady;
        if (readinessFilter === "Needs packet") return !task.agentReady;
        return true;
      })
      .filter((task) => !blockedOnly || task.status === "Blocked" || Boolean(task.blockedReason))
      .filter((task) => {
        if (!term) return true;
        const nodeTitle = task.linkedNodeId
          ? nodes.find((node) => node.id === task.linkedNodeId)?.title ?? ""
          : "";
        return [
          task.title,
          task.description,
          task.agentObjective,
          task.agentContext,
          task.category,
          nodeTitle,
        ].some((value) => value.toLowerCase().includes(term));
      })
      .sort((a, b) => {
        const byOrder = a.sortOrder - b.sortOrder;
        if (byOrder !== 0) return byOrder;
        return Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
      });
  }, [blockedOnly, nodes, priorityFilter, readinessFilter, roleFilter, search, tasks]);

  const totalHealth = useMemo(() => {
    const values = Array.from(healthByRole.values());
    if (!values.length) return 100;
    return Math.round(values.reduce((sum, health) => sum + health.score, 0) / values.length);
  }, [healthByRole]);

  useEffect(() => {
    if (!selectedRoleId && roles[0]) setSelectedRoleId(roles[0].id);
    if (selectedRoleId && !roles.some((role) => role.id === selectedRoleId)) {
      setSelectedRoleId(roles[0]?.id);
    }
    if (roleFilter !== "all" && !roles.some((role) => role.id === roleFilter)) {
      setRoleFilter(roles[0]?.id ?? "all");
    }
  }, [roleFilter, roles, selectedRoleId]);

  useEffect(() => {
    if (selectedTaskId && !tasks.some((task) => task.id === selectedTaskId)) {
      setSelectedTaskId(undefined);
    }
  }, [selectedTaskId, tasks]);

  function selectRole(roleId: string) {
    setSelectedRoleId(roleId);
    setRoleFilter(roleId);
  }

  function createTaskForRole(status: TaskStatus = "Backlog") {
    const role = selectedRole ?? roles[0];
    if (!role) return;
    addTask({
      title: `${role.name} task`,
      status,
      assignedRoleId: role.id,
      linkedNodeId: selectedNodeId,
      category: selectedNode?.category ?? "Planning",
      agentContext: selectedNode
        ? `WarMap node: ${selectedNode.title}\n${selectedNode.description}`
        : "",
      sortOrder: tasks.length,
    });
  }

  return (
    <aside
      className={cn(
        "flex min-h-0 flex-col border-slate-800/80 bg-board-900",
        mode === "compact" ? "border-l" : "h-full border",
      )}
    >
      <CockpitHeader
        mode={mode}
        totalHealth={totalHealth}
        onCreateTask={() => createTaskForRole()}
        onExpand={() =>
          mode === "expanded" ? setFullscreenPanel(undefined) : setExpandedPanel("planning")
        }
        onHide={() => hidePanel("planning")}
      />

      {mode === "expanded" ? (
        <div className="grid min-h-0 flex-1 grid-cols-[286px_minmax(520px,1fr)_360px] overflow-hidden max-2xl:grid-cols-[260px_minmax(480px,1fr)_320px] max-xl:grid-cols-[240px_minmax(0,1fr)]">
          <WorkstreamRail
            roles={roles}
            tasks={tasks}
            selectedRoleId={selectedRole?.id}
            healthByRole={healthByRole}
            onSelectRole={selectRole}
            onUpdateRole={updateRole}
          />
          <section className="flex min-h-0 flex-col border-r border-slate-800/80 max-xl:border-r-0">
            <BoardControls
              roles={roles}
              roleFilter={roleFilter}
              priorityFilter={priorityFilter}
              readinessFilter={readinessFilter}
              blockedOnly={blockedOnly}
              search={search}
              selectedRole={selectedRole}
              selectedNode={selectedNode}
              onRoleFilterChange={setRoleFilter}
              onPriorityFilterChange={setPriorityFilter}
              onReadinessFilterChange={setReadinessFilter}
              onBlockedOnlyChange={setBlockedOnly}
              onSearchChange={setSearch}
              onCreatePlanned={() => createTaskForRole("Planned")}
            />
            <BoardLanes
              tasks={filteredTasks}
              roles={roles}
              nodes={nodes}
              selectedTaskId={selectedTaskId}
              onSelectTask={setSelectedTaskId}
              onMoveTask={moveTask}
            />
          </section>
          <TaskInspector
            task={selectedTask}
            roles={roles}
            nodes={nodes}
            linkedNode={linkedNode}
            linkedNotes={linkedNotes}
            onUpdateTask={updateTask}
            onMoveTask={moveTask}
            onSetPacket={setTaskAgentPacket}
            onMarkBlocked={markTaskBlocked}
            onMarkAgentReady={markTaskAgentReady}
            onCreateTask={() => createTaskForRole("Planned")}
          />
        </div>
      ) : (
        <CompactHealthPanel
          roles={roles}
          tasks={tasks}
          healthByRole={healthByRole}
          onSelectRole={(roleId) => {
            selectRole(roleId);
            setExpandedPanel("planning");
          }}
        />
      )}
    </aside>
  );
}

function CockpitHeader({
  mode,
  totalHealth,
  onCreateTask,
  onExpand,
  onHide,
}: {
  mode: "compact" | "expanded";
  totalHealth: number;
  onCreateTask: () => void;
  onExpand: () => void;
  onHide: () => void;
}) {
  return (
    <div className="border-b border-slate-800/80 p-3">
      <div className="flex items-center justify-between gap-2">
        <button onClick={onExpand} className="min-w-0 text-left" title="Open planning focus">
          <div className="text-[11px] uppercase text-slate-500">Planning Control</div>
          <div className="truncate text-sm font-semibold text-slate-100">
            {mode === "expanded" ? "Workstream cockpit" : "Workstream health"}
          </div>
        </button>
        <div className="flex items-center gap-1">
          <span className="hidden rounded border border-slate-800 bg-board-950 px-2 py-1 text-[11px] text-slate-400 2xl:inline-flex">
            {totalHealth}% health
          </span>
          <button
            onClick={onCreateTask}
            className="rounded p-1 text-accent-300 hover:bg-accent-400/10"
            title="New role task"
          >
            <Plus size={16} />
          </button>
          <button
            onClick={onExpand}
            className="rounded p-1 text-slate-400 hover:bg-board-800 hover:text-slate-100"
            title={mode === "expanded" ? "Exit focus" : "Open planning focus"}
          >
            {mode === "expanded" ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>
          <button
            onClick={onHide}
            className="rounded p-1 text-slate-500 hover:bg-danger-500/10 hover:text-danger-200"
            title="Remove planning from layout"
          >
            <X size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}

function WorkstreamRail({
  roles,
  tasks,
  selectedRoleId,
  healthByRole,
  onSelectRole,
  onUpdateRole,
}: {
  roles: PlanningRole[];
  tasks: Task[];
  selectedRoleId?: string;
  healthByRole: Map<string, Health>;
  onSelectRole: (roleId: string) => void;
  onUpdateRole: (id: string, patch: Partial<PlanningRole>) => void;
}) {
  return (
    <section className="min-h-0 overflow-y-auto border-r border-slate-800/80 p-3">
      <div className="mb-3 flex items-center justify-between gap-2 text-xs text-slate-500">
        <span>{tasks.length} tasks</span>
        <span>{roles.length} workstreams</span>
      </div>
      <div className="space-y-2">
        {roles.map((role) => {
          const roleTasks = tasks.filter((task) => task.assignedRoleId === role.id);
          const health = healthByRole.get(role.id) ?? emptyHealth;
          return (
            <button
              key={role.id}
              onClick={() => onSelectRole(role.id)}
              className={cn(
                "w-full rounded border p-3 text-left transition",
                selectedRoleId === role.id
                  ? "border-accent-400/35 bg-accent-400/10"
                  : "border-slate-800 bg-board-950/70 hover:border-slate-700",
              )}
            >
              <div className="mb-2 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-slate-100">{role.name}</div>
                  <div className="mt-1 line-clamp-2 text-[11px] leading-4 text-slate-500">
                    {role.focus || role.description}
                  </div>
                </div>
                <HealthPill label={health.label} />
              </div>
              <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-slate-800">
                <div
                  className={cn("h-full rounded-full", healthBarClass(health.label))}
                  style={{ width: `${health.score}%` }}
                />
              </div>
              <div className="grid grid-cols-4 gap-1 text-center text-[10px] uppercase text-slate-500">
                <Metric value={health.wip} label="WIP" />
                <Metric value={health.blockers} label="Blk" />
                <Metric value={health.ready} label="Ready" />
                <Metric value={health.progress} label="Done" suffix="%" />
              </div>
              <div className="mt-2 grid grid-cols-[1fr_64px] gap-2">
                <select
                  value={role.status}
                  onClick={(event) => event.stopPropagation()}
                  onChange={(event) =>
                    onUpdateRole(role.id, {
                      status: event.target.value as PlanningRole["status"],
                    })
                  }
                  className="h-8 rounded border border-slate-800 bg-board-900 px-2 text-[11px] text-slate-300 outline-none"
                >
                  {roleStatuses.map((status) => (
                    <option key={status}>{status}</option>
                  ))}
                </select>
                <input
                  value={role.wipLimit}
                  type="number"
                  min={1}
                  max={20}
                  title="WIP limit"
                  onClick={(event) => event.stopPropagation()}
                  onChange={(event) =>
                    onUpdateRole(role.id, { wipLimit: Number(event.target.value) || 1 })
                  }
                  className="h-8 rounded border border-slate-800 bg-board-900 px-2 text-[11px] text-slate-300 outline-none"
                />
              </div>
              <div className="mt-2 text-[10px] uppercase text-slate-600">
                {roleTasks.length} total / limit {role.wipLimit}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function BoardControls({
  roles,
  roleFilter,
  priorityFilter,
  readinessFilter,
  blockedOnly,
  search,
  selectedRole,
  selectedNode,
  onRoleFilterChange,
  onPriorityFilterChange,
  onReadinessFilterChange,
  onBlockedOnlyChange,
  onSearchChange,
  onCreatePlanned,
}: {
  roles: PlanningRole[];
  roleFilter: string;
  priorityFilter: Priority | "All";
  readinessFilter: ReadinessFilter;
  blockedOnly: boolean;
  search: string;
  selectedRole?: PlanningRole;
  selectedNode?: WarMapNode;
  onRoleFilterChange: (value: string) => void;
  onPriorityFilterChange: (value: Priority | "All") => void;
  onReadinessFilterChange: (value: ReadinessFilter) => void;
  onBlockedOnlyChange: (value: boolean) => void;
  onSearchChange: (value: string) => void;
  onCreatePlanned: () => void;
}) {
  return (
    <div className="border-b border-slate-800/80 p-3">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] uppercase text-slate-500">Agent Planning Board</div>
          <div className="truncate text-base font-semibold text-slate-100">
            {selectedRole?.name ?? "All workstreams"}
          </div>
          <div className="mt-1 truncate text-xs text-slate-500">
            {selectedNode ? `WarMap context: ${selectedNode.title}` : "No WarMap node selected"}
          </div>
        </div>
        <ControlButton onClick={onCreatePlanned}>
          <Plus size={14} /> Planned task
        </ControlButton>
      </div>
      <div className="grid gap-2 xl:grid-cols-[minmax(180px,1fr)_180px_140px_150px_auto]">
        <label className="relative block">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
            size={14}
          />
          <input
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search task, packet, node..."
            className="h-10 w-full rounded border border-slate-800 bg-board-950 pl-9 pr-3 text-xs text-slate-200 outline-none placeholder:text-slate-600 focus:border-accent-400/40"
          />
        </label>
        <select
          value={roleFilter}
          onChange={(event) => onRoleFilterChange(event.target.value)}
          className="h-10 rounded border border-slate-800 bg-board-950 px-2 text-xs text-slate-300 outline-none"
        >
          <option value="all">All workstreams</option>
          {roles.map((role) => (
            <option key={role.id} value={role.id}>
              {role.name}
            </option>
          ))}
        </select>
        <select
          value={priorityFilter}
          onChange={(event) => onPriorityFilterChange(event.target.value as Priority | "All")}
          className="h-10 rounded border border-slate-800 bg-board-950 px-2 text-xs text-slate-300 outline-none"
        >
          <option value="All">All priorities</option>
          {priorities.map((priority) => (
            <option key={priority}>{priority}</option>
          ))}
        </select>
        <select
          value={readinessFilter}
          onChange={(event) => onReadinessFilterChange(event.target.value as ReadinessFilter)}
          className="h-10 rounded border border-slate-800 bg-board-950 px-2 text-xs text-slate-300 outline-none"
        >
          {readinessFilters.map((filter) => (
            <option key={filter}>{filter}</option>
          ))}
        </select>
        <button
          onClick={() => onBlockedOnlyChange(!blockedOnly)}
          aria-pressed={blockedOnly}
          className={cn(
            "inline-flex h-10 items-center justify-center gap-2 rounded border px-3 text-xs font-medium",
            blockedOnly
              ? "border-danger-400/30 bg-danger-500/10 text-danger-100"
              : "border-slate-800 bg-board-950 text-slate-400 hover:border-slate-600",
          )}
        >
          <ListFilter size={14} /> Blocked
        </button>
      </div>
    </div>
  );
}

function BoardLanes({
  tasks,
  roles,
  nodes,
  selectedTaskId,
  onSelectTask,
  onMoveTask,
}: {
  tasks: Task[];
  roles: PlanningRole[];
  nodes: WarMapNode[];
  selectedTaskId?: string;
  onSelectTask: (taskId: string) => void;
  onMoveTask: (
    id: string,
    patch: Pick<Partial<Task>, "status" | "assignedRoleId" | "sortOrder">,
  ) => void;
}) {
  return (
    <div className="min-h-0 flex-1 overflow-auto p-3">
      <div className="grid min-w-[980px] grid-cols-5 gap-2">
        {taskStatuses.map((status) => {
          const laneTasks = tasks.filter((task) => task.status === status);
          return (
            <section key={status} className="min-h-[520px] min-w-0 rounded border border-slate-800 bg-board-950/60">
              <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2">
                <div className="text-xs font-semibold text-slate-100">{status}</div>
                <div className="text-[11px] text-slate-500">{laneTasks.length}</div>
              </div>
              <div className="space-y-2 p-2">
                {laneTasks.length ? (
                  laneTasks.map((task, index) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      role={roles.find((role) => role.id === task.assignedRoleId)}
                      node={task.linkedNodeId ? nodes.find((item) => item.id === task.linkedNodeId) : undefined}
                      selected={task.id === selectedTaskId}
                      onSelect={() => onSelectTask(task.id)}
                      onMove={(nextStatus) =>
                        onMoveTask(task.id, { status: nextStatus, sortOrder: index })
                      }
                    />
                  ))
                ) : (
                  <div className="rounded border border-dashed border-slate-800 p-3 text-xs text-slate-600">
                    No tasks
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function TaskCard({
  task,
  role,
  node,
  selected,
  onSelect,
  onMove,
}: {
  task: Task;
  role?: PlanningRole;
  node?: WarMapNode;
  selected: boolean;
  onSelect: () => void;
  onMove: (status: TaskStatus) => void;
}) {
  const blocked = task.status === "Blocked" || Boolean(task.blockedReason);
  return (
    <article
      className={cn(
        "rounded border bg-board-900 p-2 transition",
        selected ? "border-accent-400/50 shadow-glow" : "border-slate-800 hover:border-slate-700",
        blocked && "border-danger-400/30 bg-danger-500/5",
      )}
    >
      <button onClick={onSelect} className="w-full text-left">
        <div className="mb-2 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="line-clamp-2 text-xs font-semibold leading-4 text-slate-100">
              {task.title}
            </div>
            <div className="mt-1 truncate text-[10px] uppercase text-slate-600">
              {role?.name ?? "No workstream"}
            </div>
          </div>
          <PriorityPill priority={task.priority} />
        </div>
        <div className="mb-2 flex flex-wrap gap-1">
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px]",
              task.agentReady
                ? "border-success-400/25 bg-success-400/10 text-success-100"
                : "border-warning-400/20 bg-warning-400/10 text-warning-100",
            )}
          >
            <Bot size={11} /> {task.agentReady ? "Ready" : "Packet"}
          </span>
          <span className="rounded border border-slate-800 bg-board-950 px-1.5 py-0.5 text-[10px] text-slate-400">
            Risk {task.riskLevel}
          </span>
          {task.estimate && (
            <span className="rounded border border-slate-800 bg-board-950 px-1.5 py-0.5 text-[10px] text-slate-400">
              {task.estimate}
            </span>
          )}
        </div>
        <div className="line-clamp-2 text-[11px] leading-4 text-slate-500">
          {task.agentObjective || task.description || "No objective yet"}
        </div>
        <div className="mt-2 flex items-center justify-between gap-2 text-[10px] uppercase text-slate-600">
          <span className="truncate">{node?.title ?? "No node"}</span>
          <span>{formatDate(task.updatedAt)}</span>
        </div>
        {blocked && (
          <div className="mt-2 line-clamp-2 rounded bg-danger-500/10 px-2 py-1 text-[10px] leading-4 text-danger-100">
            {task.blockedReason || "Blocked"}
          </div>
        )}
      </button>
      <div className="mt-2 grid grid-cols-2 gap-1">
        {taskStatuses
          .filter((status) => status !== task.status)
          .slice(0, 2)
          .map((status) => (
            <button
              key={status}
              onClick={() => onMove(status)}
              className="h-7 rounded border border-slate-800 bg-board-950 px-2 text-[10px] text-slate-400 hover:border-slate-600 hover:text-slate-100"
            >
              {status}
            </button>
          ))}
      </div>
    </article>
  );
}

function TaskInspector({
  task,
  roles,
  nodes,
  linkedNode,
  linkedNotes,
  onUpdateTask,
  onMoveTask,
  onSetPacket,
  onMarkBlocked,
  onMarkAgentReady,
  onCreateTask,
}: {
  task?: Task;
  roles: PlanningRole[];
  nodes: WarMapNode[];
  linkedNode?: WarMapNode;
  linkedNotes: Array<{ id: string; title: string; type: string; updatedAt: string }>;
  onUpdateTask: (id: string, patch: Partial<Task>) => void;
  onMoveTask: (
    id: string,
    patch: Pick<Partial<Task>, "status" | "assignedRoleId" | "sortOrder">,
  ) => void;
  onSetPacket: (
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
  onMarkBlocked: (id: string, reason: string) => void;
  onMarkAgentReady: (id: string, ready: boolean) => void;
  onCreateTask: () => void;
}) {
  if (!task) {
    return (
      <aside className="flex min-h-0 flex-col border-l border-slate-800/80 bg-board-900 p-4 max-xl:hidden">
        <div className="flex flex-1 flex-col items-center justify-center rounded border border-dashed border-slate-800 p-6 text-center">
          <ClipboardCheck className="mb-3 text-slate-600" size={28} />
          <div className="text-sm font-semibold text-slate-200">No task selected</div>
          <div className="mt-2 max-w-xs text-xs leading-5 text-slate-500">
            Select a card to shape its agent packet, links, risk, and blockers.
          </div>
          <ControlButton onClick={onCreateTask} className="mt-4">
            <Plus size={14} /> Planned task
          </ControlButton>
        </div>
      </aside>
    );
  }

  return (
    <aside className="min-h-0 overflow-y-auto border-l border-slate-800/80 bg-board-900 p-3 max-xl:hidden">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] uppercase text-slate-500">Task Inspector</div>
          <input
            value={task.title}
            onChange={(event) => onUpdateTask(task.id, { title: event.target.value })}
            className="mt-1 w-full bg-transparent text-base font-semibold text-slate-100 outline-none"
          />
        </div>
        <button
          onClick={() => onMarkAgentReady(task.id, !task.agentReady)}
          className={cn(
            "inline-flex h-8 shrink-0 items-center gap-1 rounded border px-2 text-[11px]",
            task.agentReady
              ? "border-success-400/25 bg-success-400/10 text-success-100"
              : "border-warning-400/20 bg-warning-400/10 text-warning-100",
          )}
        >
          <Bot size={13} /> {task.agentReady ? "Ready" : "Packet"}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <SelectField
          label="Status"
          value={task.status}
          onChange={(value) => onMoveTask(task.id, { status: value as TaskStatus })}
          options={taskStatuses}
        />
        <SelectField
          label="Priority"
          value={task.priority}
          onChange={(value) => onUpdateTask(task.id, { priority: value as Priority })}
          options={priorities}
        />
        <SelectField
          label="Workstream"
          value={task.assignedRoleId}
          onChange={(value) => onMoveTask(task.id, { assignedRoleId: value })}
          options={roles.map((role) => ({ label: role.name, value: role.id }))}
        />
        <SelectField
          label="Risk"
          value={task.riskLevel}
          onChange={(value) => onSetPacket(task.id, { riskLevel: value as RiskLevel })}
          options={riskLevels}
        />
        <SelectField
          label="Estimate"
          value={task.estimate ?? ""}
          onChange={(value) =>
            onSetPacket(task.id, { estimate: value ? (value as TaskEstimate) : undefined })
          }
          options={[{ label: "Unset", value: "" }, ...taskEstimates.map((item) => ({ label: item, value: item }))]}
        />
        <SelectField
          label="WarMap Node"
          value={task.linkedNodeId ?? ""}
          onChange={(value) => onUpdateTask(task.id, { linkedNodeId: value || undefined })}
          options={[{ label: "No node", value: "" }, ...nodes.map((node) => ({ label: node.title, value: node.id }))]}
        />
      </div>

      <InspectorBlock title="Task Brief" icon={<FileText size={14} />}>
        <textarea
          value={task.description}
          onChange={(event) => onUpdateTask(task.id, { description: event.target.value })}
          rows={3}
          placeholder="Short human-readable task brief"
          className={textareaClass}
        />
      </InspectorBlock>

      <InspectorBlock title="Agent Handoff Packet" icon={<Bot size={14} />}>
        <Label text="Objective" />
        <textarea
          value={task.agentObjective}
          onChange={(event) => onSetPacket(task.id, { agentObjective: event.target.value })}
          rows={3}
          placeholder="What the future agent should accomplish"
          className={textareaClass}
        />
        <Label text="Context" />
        <textarea
          value={task.agentContext}
          onChange={(event) => onSetPacket(task.id, { agentContext: event.target.value })}
          rows={4}
          placeholder="Constraints, relevant decisions, current state"
          className={textareaClass}
        />
        <Label text="Acceptance Criteria" />
        <textarea
          value={task.acceptanceCriteria.join("\n")}
          onChange={(event) =>
            onSetPacket(task.id, {
              acceptanceCriteria: linesFromText(event.target.value),
            })
          }
          rows={4}
          placeholder="One criterion per line"
          className={textareaClass}
        />
        <Label text="Files Hint" />
        <textarea
          value={task.filesHint.join("\n")}
          onChange={(event) =>
            onSetPacket(task.id, {
              filesHint: linesFromText(event.target.value),
            })
          }
          rows={3}
          placeholder="apps/web/components/example.tsx"
          className={textareaClass}
        />
      </InspectorBlock>

      <InspectorBlock title="Blockers" icon={<ShieldAlert size={14} />}>
        <textarea
          value={task.blockedReason ?? ""}
          onChange={(event) => onUpdateTask(task.id, { blockedReason: event.target.value })}
          rows={3}
          placeholder="What is preventing movement?"
          className={textareaClass}
        />
        <ControlButton
          variant="ghost"
          onClick={() => onMarkBlocked(task.id, task.blockedReason ?? "Needs unblock decision")}
          className="mt-2 w-full"
        >
          <AlertTriangle size={14} /> Mark blocked
        </ControlButton>
      </InspectorBlock>

      <InspectorBlock title="Linked Context" icon={<ClipboardCheck size={14} />}>
        <div className="rounded border border-slate-800 bg-board-950 p-2 text-xs text-slate-400">
          <div className="font-semibold text-slate-200">{linkedNode?.title ?? "No WarMap node"}</div>
          <div className="mt-1 line-clamp-3 text-[11px] leading-4 text-slate-500">
            {linkedNode?.description ?? "Link a node to give the agent spatial project context."}
          </div>
        </div>
        <div className="mt-2 space-y-1">
          {linkedNotes.length ? (
            linkedNotes.map((note) => (
              <div key={note.id} className="rounded border border-slate-800 bg-board-950 px-2 py-1.5">
                <div className="truncate text-xs text-slate-200">{note.title}</div>
                <div className="text-[10px] uppercase text-slate-600">
                  {note.type} / {formatDate(note.updatedAt)}
                </div>
              </div>
            ))
          ) : (
            <div className="rounded border border-dashed border-slate-800 p-2 text-xs text-slate-600">
              No linked notes
            </div>
          )}
        </div>
      </InspectorBlock>
    </aside>
  );
}

function CompactHealthPanel({
  roles,
  tasks,
  healthByRole,
  onSelectRole,
}: {
  roles: PlanningRole[];
  tasks: Task[];
  healthByRole: Map<string, Health>;
  onSelectRole: (roleId: string) => void;
}) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-3">
      <div className="mb-3 grid grid-cols-2 gap-2 text-[11px]">
        <span className="rounded bg-board-800 px-2 py-1 text-slate-400">Tasks: {tasks.length}</span>
        <span className="rounded bg-board-800 px-2 py-1 text-slate-400">
          Ready: {tasks.filter((task) => task.agentReady).length}
        </span>
      </div>
      <div className="space-y-2">
        {roles.map((role) => {
          const health = healthByRole.get(role.id) ?? emptyHealth;
          return (
            <button
              key={role.id}
              onClick={() => onSelectRole(role.id)}
              className="w-full rounded border border-slate-800 bg-board-950/70 p-3 text-left hover:border-slate-700"
            >
              <div className="mb-2 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-slate-100">{role.name}</div>
                  <div className="mt-1 truncate text-[11px] text-slate-500">{role.focus || role.description}</div>
                </div>
                <StatusDot status={role.status} />
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
                <div
                  className={cn("h-full rounded-full", healthBarClass(health.label))}
                  style={{ width: `${health.score}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-[10px] uppercase text-slate-600">
                <span>{health.label}</span>
                <span>
                  {health.wip}/{role.wipLimit} WIP
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function SelectField({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly string[] | Array<{ label: string; value: string }>;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10px] uppercase text-slate-600">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-9 w-full rounded border border-slate-800 bg-board-950 px-2 text-[11px] text-slate-300 outline-none"
      >
        {options.map((option) => {
          const item = typeof option === "string" ? { label: option, value: option } : option;
          return (
            <option key={`${label}-${item.value}`} value={item.value}>
              {item.label}
            </option>
          );
        })}
      </select>
    </label>
  );
}

function InspectorBlock({
  title,
  icon,
  children,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="mt-3 rounded border border-slate-800 bg-board-950/60 p-3">
      <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-100">
        <span className="text-slate-500">{icon}</span>
        {title}
      </div>
      {children}
    </section>
  );
}

function Label({ text }: { text: string }) {
  return <div className="mb-1 mt-2 text-[10px] uppercase text-slate-600">{text}</div>;
}

function Metric({ value, label, suffix = "" }: { value: number; label: string; suffix?: string }) {
  return (
    <span className="rounded bg-board-800 px-1 py-1">
      <span className="text-slate-300">
        {value}
        {suffix}
      </span>{" "}
      {label}
    </span>
  );
}

function HealthPill({ label }: { label: HealthLabel }) {
  return (
    <span
      className={cn(
        "shrink-0 rounded border px-1.5 py-0.5 text-[10px]",
        label === "Healthy" && "border-success-400/25 bg-success-400/10 text-success-100",
        label === "Watch" && "border-warning-400/25 bg-warning-400/10 text-warning-100",
        label === "Blocked" && "border-danger-400/30 bg-danger-500/10 text-danger-100",
        label === "Overloaded" && "border-special-400/25 bg-special-400/10 text-special-100",
        label === "Underspecified" && "border-accent-400/25 bg-accent-400/10 text-accent-100",
      )}
    >
      {label}
    </span>
  );
}

function PriorityPill({ priority }: { priority: Priority }) {
  return (
    <span
      className={cn(
        "shrink-0 rounded border px-1.5 py-0.5 text-[10px]",
        priority === "Critical" && "border-danger-400/30 bg-danger-500/10 text-danger-100",
        priority === "High" && "border-warning-400/25 bg-warning-400/10 text-warning-100",
        priority === "Medium" && "border-accent-400/20 bg-accent-400/10 text-accent-100",
        priority === "Low" && "border-slate-700 bg-board-950 text-slate-400",
      )}
    >
      {priority}
    </span>
  );
}

function StatusDot({ status }: { status: "Idle" | "Queued" | "Active" | "Blocked" }) {
  return (
    <Circle
      size={10}
      className={
        status === "Blocked"
          ? "text-danger-300"
          : status === "Active"
            ? "text-success-300"
            : status === "Queued"
              ? "text-warning-300"
              : "text-slate-600"
      }
      fill="currentColor"
    />
  );
}

function getWorkstreamHealth(role: PlanningRole, roleTasks: Task[]): Health {
  const activeTasks = roleTasks.filter((task) => task.status !== "Backlog" && task.status !== "Done");
  const done = roleTasks.filter((task) => task.status === "Done").length;
  const blockers = roleTasks.filter((task) => task.status === "Blocked" || task.blockedReason).length;
  const ready = roleTasks.filter((task) => task.agentReady).length;
  const stale = activeTasks.filter((task) => isStale(task.updatedAt)).length;
  const underspecified = activeTasks.filter((task) => !isAgentPacketComplete(task)).length;
  const overLimit = Math.max(0, activeTasks.length - role.wipLimit);
  const progress = roleTasks.length ? Math.round((done / roleTasks.length) * 100) : role.progress;
  const score = clamp(
    100 - blockers * 22 - overLimit * 14 - stale * 10 - underspecified * 8 + Math.round(progress * 0.12),
    0,
    100,
  );
  const label = healthLabel(score, blockers, overLimit, underspecified, activeTasks.length);

  return {
    score,
    label,
    blockers,
    ready,
    wip: activeTasks.length,
    stale,
    underspecified,
    progress,
  };
}

function healthLabel(
  score: number,
  blockers: number,
  overLimit: number,
  underspecified: number,
  activeCount: number,
): HealthLabel {
  if (blockers > 0) return "Blocked";
  if (overLimit > 0) return "Overloaded";
  if (activeCount > 0 && underspecified >= Math.max(1, Math.ceil(activeCount / 2))) {
    return "Underspecified";
  }
  if (score < 72) return "Watch";
  return "Healthy";
}

function isAgentPacketComplete(task: Task) {
  return Boolean(
    task.agentReady &&
      task.agentObjective.trim() &&
      task.agentContext.trim() &&
      task.acceptanceCriteria.length,
  );
}

function isStale(updatedAt: string) {
  const sevenDays = 7 * 24 * 60 * 60 * 1000;
  return Date.now() - Date.parse(updatedAt) > sevenDays;
}

function healthBarClass(label: HealthLabel) {
  if (label === "Healthy") return "bg-success-300";
  if (label === "Blocked") return "bg-danger-300";
  if (label === "Overloaded") return "bg-special-300";
  if (label === "Underspecified") return "bg-accent-300";
  return "bg-warning-300";
}

function linesFromText(value: string) {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

const textareaClass =
  "w-full resize-none rounded border border-slate-800 bg-board-900 p-2 text-xs text-slate-300 outline-none placeholder:text-slate-600 focus:border-accent-400/40";

const emptyHealth: Health = {
  score: 100,
  label: "Healthy",
  blockers: 0,
  ready: 0,
  wip: 0,
  stale: 0,
  underspecified: 0,
  progress: 0,
};
