"use client";

import { useEffect, useRef } from "react";
import { useWarRoomStore } from "@/lib/store";

export function HydrateWarRoom({ children }: { children: React.ReactNode }) {
  const hydrate = useWarRoomStore((state) => state.hydrate);
  const hydrated = useWarRoomStore((state) => state.hydrated);
  const hydrateStarted = useRef(false);

  useEffect(() => {
    if (hydrateStarted.current) return;
    hydrateStarted.current = true;
    void hydrate();
  }, [hydrate]);

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-board-950 text-sm text-slate-400">
        Initializing WarRoom...
      </div>
    );
  }

  return children;
}
