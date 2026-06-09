"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { useWarRoomStore } from "@/lib/store";

export function WorkspaceSessionSync() {
  const pathname = usePathname();
  const router = useRouter();
  const currentProjectId = useWarRoomStore((state) => state.currentProjectId);
  const currentRoute = useWarRoomStore((state) => state.currentRoute);
  const setCurrentRoute = useWarRoomStore((state) => state.setCurrentRoute);
  const restoredProjectId = useRef<string | undefined>(undefined);
  const restoring = useRef(false);

  useEffect(() => {
    if (!currentProjectId || restoredProjectId.current === currentProjectId) {
      return;
    }
    restoredProjectId.current = currentProjectId;
    if (currentRoute && currentRoute !== pathname) {
      restoring.current = true;
      router.replace(currentRoute);
    }
  }, [currentProjectId, currentRoute, pathname, router]);

  useEffect(() => {
    if (!currentProjectId) return;
    if (restoring.current) {
      if (pathname === currentRoute) restoring.current = false;
      return;
    }
    if (pathname !== currentRoute) setCurrentRoute(pathname);
  }, [currentProjectId, currentRoute, pathname, setCurrentRoute]);

  return null;
}
