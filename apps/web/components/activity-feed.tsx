"use client";

import { Maximize2, X } from "lucide-react";
import { activityFilters } from "@/lib/types";
import { formatTime } from "@/lib/utils";
import { useWarRoomStore } from "@/lib/store";

export function ActivityFeed({ mode = "compact" }: { mode?: "compact" | "fullscreen" }) {
  const activities = useWarRoomStore((state) => state.activities);
  const activityFilter = useWarRoomStore((state) => state.activityFilter);
  const setActivityFilter = useWarRoomStore((state) => state.setActivityFilter);
  const hidePanel = useWarRoomStore((state) => state.hidePanel);
  const setFullscreenPanel = useWarRoomStore((state) => state.setFullscreenPanel);
  const filtered = activityFilter === "All" ? activities : activities.filter((activity) => activity.type === activityFilter);

  return (
    <footer className={`grid min-h-0 ${mode === "fullscreen" ? "h-full border" : "h-full border-t"} grid-rows-[auto_minmax(0,1fr)] border-slate-800/80 bg-board-900`}>
      <div className="flex min-h-[42px] flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 px-4 py-2">
        <div>
          <div className="text-[11px] uppercase text-slate-500">Activity Timeline</div>
          <div className="text-sm font-semibold text-slate-100">Project history</div>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-1">
          {activityFilters.map((filter) => (
            <button key={filter} onClick={() => setActivityFilter(filter)} className={`rounded px-2 py-1 text-[11px] ${activityFilter === filter ? "bg-accent-400/10 text-accent-100" : "text-slate-500 hover:text-slate-200"}`}>
              {filter}
            </button>
          ))}
          <button onClick={() => setFullscreenPanel("activity")} className="rounded p-1 text-slate-500 hover:bg-board-800 hover:text-slate-100" title="Fullscreen timeline">
            <Maximize2 size={15} />
          </button>
          <button onClick={() => hidePanel("activity")} className="rounded p-1 text-slate-500 hover:bg-danger-500/10 hover:text-danger-200" title="Remove timeline">
            <X size={15} />
          </button>
        </div>
      </div>
      <div className="overflow-y-auto px-4 py-2">
        {filtered.length === 0 ? (
          <div className="flex h-full items-center justify-between rounded border border-dashed border-slate-700/70 px-4 text-sm text-slate-500">
            <span>No activity yet.</span>
            <span className="text-accent-200">Add first idea</span>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 max-lg:grid-cols-1">
            {filtered.map((activity) => (
              <div key={activity.id} className="grid grid-cols-[54px_1fr] gap-2 rounded border border-slate-800 bg-board-950/70 px-3 py-2 text-xs">
                <span className="text-slate-500">{formatTime(activity.timestamp)}</span>
                <span className="min-w-0 break-words">
                  <span className="text-slate-200">{activity.title}</span>
                  <span className="ml-2 text-slate-600">{activity.description}</span>
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </footer>
  );
}
