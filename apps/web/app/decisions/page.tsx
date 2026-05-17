"use client";

import { Plus } from "lucide-react";
import { AppFrame } from "@/components/app-frame";
import { ControlButton } from "@/components/control-button";
import { decisionStatuses, type DecisionStatus } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { useWarRoomStore } from "@/lib/store";

export default function DecisionsPage() {
  const decisions = useWarRoomStore((state) => state.decisions);
  const nodes = useWarRoomStore((state) => state.nodes);
  const notes = useWarRoomStore((state) => state.notes);
  const tasks = useWarRoomStore((state) => state.tasks);
  const addDecision = useWarRoomStore((state) => state.addDecision);
  const updateDecision = useWarRoomStore((state) => state.updateDecision);

  return (
    <AppFrame title="Decisions" kicker="Manual decision log">
      <div className="mb-3 flex items-center justify-between rounded border border-slate-800 bg-board-900 p-3">
        <div className="text-sm text-slate-400">Record what was chosen, why, which alternatives were considered, and what it affects.</div>
        <ControlButton onClick={() => addDecision({ title: "New decision", summary: "", reason: "", alternatives: "" })}>
          <Plus size={14} /> Decision
        </ControlButton>
      </div>
      {decisions.length === 0 ? (
        <div className="rounded border border-dashed border-slate-700/70 bg-board-900 p-8 text-center text-sm text-slate-500">No decisions yet. Capture the first architectural or product choice.</div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {decisions.map((decision) => (
            <article key={decision.id} className="rounded border border-slate-800 bg-board-900 p-3">
              <div className="mb-3 flex items-start justify-between gap-2">
                <input value={decision.title} onChange={(event) => updateDecision(decision.id, { title: event.target.value })} className="min-w-0 flex-1 bg-transparent text-base font-semibold text-slate-100 outline-none" />
                <select value={decision.status} onChange={(event) => updateDecision(decision.id, { status: event.target.value as DecisionStatus })} className="h-8 rounded border border-slate-800 bg-board-950 px-2 text-[11px] text-slate-300">
                  {decisionStatuses.map((status) => <option key={status}>{status}</option>)}
                </select>
              </div>
              <Field label="Summary" value={decision.summary} onChange={(summary) => updateDecision(decision.id, { summary })} />
              <Field label="Reason" value={decision.reason} onChange={(reason) => updateDecision(decision.id, { reason })} />
              <Field label="Alternatives" value={decision.alternatives} onChange={(alternatives) => updateDecision(decision.id, { alternatives })} />
              <select value={decision.linkedNodeId ?? ""} onChange={(event) => updateDecision(decision.id, { linkedNodeId: event.target.value || undefined })} className="mb-2 h-8 w-full rounded border border-slate-800 bg-board-950 px-2 text-xs text-slate-300">
                <option value="">Related WarMap node</option>
                {nodes.map((node) => <option key={node.id} value={node.id}>{node.title}</option>)}
              </select>
              <div className="text-[10px] uppercase text-slate-600">
                {formatDate(decision.updatedAt)} / {decision.linkedNoteIds.filter((id) => notes.some((note) => note.id === id)).length} notes / {decision.linkedTaskIds.filter((id) => tasks.some((task) => task.id === id)).length} tasks
              </div>
            </article>
          ))}
        </div>
      )}
    </AppFrame>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="mb-2 block">
      <span className="mb-1 block text-[10px] uppercase text-slate-600">{label}</span>
      <textarea value={value} onChange={(event) => onChange(event.target.value)} rows={3} className="w-full resize-none rounded border border-slate-800 bg-board-950 p-2 text-xs text-slate-300 outline-none" />
    </label>
  );
}
