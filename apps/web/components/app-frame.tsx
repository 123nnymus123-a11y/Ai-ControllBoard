"use client";

import { HydrateWarRoom } from "@/components/hydrate-warroom";
import { StartMenu } from "@/components/start-menu";
import { TopCommandBar } from "@/components/top-command-bar";
import { useWarRoomStore } from "@/lib/store";

export function AppFrame({ children, title, kicker }: { children: React.ReactNode; title: string; kicker: string }) {
  return (
    <HydrateWarRoom>
      <AppFrameContent title={title} kicker={kicker}>{children}</AppFrameContent>
    </HydrateWarRoom>
  );
}

function AppFrameContent({ children, title, kicker }: { children: React.ReactNode; title: string; kicker: string }) {
  const startMenuOpen = useWarRoomStore((state) => state.startMenuOpen);

  if (startMenuOpen) {
    return <StartMenu />;
  }

  return (
    <div className="grid min-h-screen grid-rows-[auto_minmax(0,1fr)] bg-board-950 text-slate-100">
      <TopCommandBar />
      <main className="min-h-0 overflow-y-auto p-4">
        <div className="mb-4 flex items-end justify-between">
          <div>
            <div className="text-[11px] uppercase text-slate-500">{kicker}</div>
            <h1 className="text-xl font-semibold">{title}</h1>
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}
