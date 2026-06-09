"use client";

import { useEffect } from "react";
import { useWarRoomStore } from "@/lib/store";

export function ThemeApplier() {
  const uiTheme = useWarRoomStore((state) => state.uiTheme);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", uiTheme);
  }, [uiTheme]);

  return null;
}
