"use client";

import { Plus } from "lucide-react";
import { AppFrame } from "@/components/app-frame";
import { ControlButton } from "@/components/control-button";
import { priorities, taskStatuses, type Priority, type TaskStatus } from "@/lib/types";
import { useWarRoomStore } from "@/lib/store";

export default function TasksPage() {
  const tasks = useWarRoomStore((state) => state.tasks);
  const nodes = useWarRoomStore((state) => state.nodes);
  const notes = useWarRoomStore((state) => state.notes);
  const roles = useWarRoomStore((state) => state.roles);
  const addTask = useWarRoomStore((state) => state.addTask);
  const updateTask = useWarRoomStore((state) => state.updateTask);

  return (
    <AppFrame title="Task Board" kicker="Compact execution lanes">
      <div className="mb-3 flex items-center justify-between rounded border border-slate-800 bg-board-900 p-3">
        <div className="text-sm text-slate-400">Manual task planning across backlog, planned work, active work, blockers, and done.</div>
        <ControlButton onClick={() => addTask({ title: "New task", description: "", status: "Backlog" })}>
          <Plus size={14} /> Task
        </ControlButton>
      </div>
      <div className="grid min-h-[calc(100vh-170px)] grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
        {taskStatuses.map((status) => {
          const laneTasks = tasks.filter((task) => task.status === status);
          return (
            <section key={status} className="min-w-0 rounded border border-slate-800 bg-board-900">
              <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2">
                <div className="text-sm font-semibold text-slate-100">{status}</div>
                <div className="text-xs text-slate-500">{laneTasks.length}</div>
              </div>
              <div className="space-y-2 p-2">
                {laneTasks.length === 0 ? (
                  <div className="rounded border border-dashed border-slate-700/70 p-3 text-xs text-slate-600">No tasks</div>
                ) : (
                  laneTasks.map((task) => (
                    <article key={task.id} className="rounded border border-slate-800 bg-board-950/75 p-3">
                      <input value={task.title} onChange={(event) => updateTask(task.id, { title: event.target.value })} className="mb-2 w-full bg-transparent text-sm font-semibold text-slate-100 outline-none" />
                      <textarea value={task.description} onChange={(event) => updateTask(task.id, { description: event.target.value })} rows={3} placeholder="Description" className="mb-2 w-full resize-none rounded border border-slate-800 bg-board-900 p-2 text-xs text-slate-300 outline-none placeholder:text-slate-600" />
                      <div className="grid grid-cols-2 gap-2">
                        <select value={task.status} onChange={(event) => updateTask(task.id, { status: event.target.value as TaskStatus })} className="h-8 rounded border border-slate-800 bg-board-900 px-2 text-[11px] text-slate-300">
                          {taskStatuses.map((item) => <option key={item}>{item}</option>)}
                        </select>
                        <select value={task.priority} onChange={(event) => updateTask(task.id, { priority: event.target.value as Priority })} className="h-8 rounded border border-slate-800 bg-board-900 px-2 text-[11px] text-slate-300">
                          {priorities.map((item) => <option key={item}>{item}</option>)}
                        </select>
                        <select value={task.assignedRoleId} onChange={(event) => updateTask(task.id, { assignedRoleId: event.target.value })} className="h-8 rounded border border-slate-800 bg-board-900 px-2 text-[11px] text-slate-300">
                          {roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
                        </select>
                        <select value={task.linkedNodeId ?? ""} onChange={(event) => updateTask(task.id, { linkedNodeId: event.target.value || undefined })} className="h-8 rounded border border-slate-800 bg-board-900 px-2 text-[11px] text-slate-300">
                          <option value="">No node</option>
                          {nodes.map((node) => <option key={node.id} value={node.id}>{node.title}</option>)}
                        </select>
                      </div>
                      <div className="mt-2 text-[10px] uppercase text-slate-600">
                        {task.category} / {task.linkedNoteIds.length} notes / {notes.filter((note) => task.linkedNoteIds.includes(note.id)).length} resolved links
                      </div>
                    </article>
                  ))
                )}
              </div>
            </section>
          );
        })}
      </div>
    </AppFrame>
  );
}
