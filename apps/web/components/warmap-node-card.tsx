"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import type { CSSProperties } from "react";
import { AlertTriangle, CheckCircle2, Clock3, Hammer, Wrench } from "lucide-react";
import { nodeIcons, type NodeIconName } from "@/components/icons";
import { adjustColorForContrast, NODE_SURFACE_BY_THEME } from "@/lib/color-contrast";
import { normalizeNodeSize } from "@/lib/node-size";
import { useWarRoomStore } from "@/lib/store";
import type { NodeSize } from "@/lib/types";
import { cn } from "@/lib/utils";

type NodeData = {
  title: string;
  description: string;
  category: string;
  status: string;
  shape: "rounded" | "square" | "pill";
  size: NodeSize | number;
  color: string;
  icon: string;
  statusSymbol: "planning" | "active" | "problems" | "fixing" | "completed";
  problemCount: number;
  linkedCount: number;
  handleConnectionCounts?: Record<HandleSide, number>;
  progress: number;
  selected: boolean;
};

type HandleSide = "top" | "right" | "bottom" | "left";

const statusSymbolMeta = {
  planning: { label: "In Planning", Icon: Clock3, className: "text-slate-300" },
  active: { label: "Active", Icon: Hammer, className: "text-accent-200" },
  problems: { label: "Problems", Icon: AlertTriangle, className: "text-warning-200" },
  fixing: { label: "Being Fixed", Icon: Wrench, className: "text-warning-200" },
  completed: { label: "Completed", Icon: CheckCircle2, className: "text-success-200" },
} as const;

const handlePositions = [
  { id: "top", position: Position.Top },
  { id: "right", position: Position.Right },
  { id: "bottom", position: Position.Bottom },
{ id: "left", position: Position.Left },
] as const;

const HANDLE_HIT_SIZE = 40;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function WarMapNodeCard({ data, selected }: NodeProps) {
  const info = data as unknown as NodeData;
  const uiTheme = useWarRoomStore((state) => state.uiTheme);
  const displayColor = adjustColorForContrast(
    info.color,
    NODE_SURFACE_BY_THEME[uiTheme],
  );
  const Icon = nodeIcons[(info.icon as NodeIconName) || "Box"] ?? nodeIcons.Box;
  const statusMeta = statusSymbolMeta[info.statusSymbol ?? "planning"];
  const StatusIcon = statusMeta.Icon;
  const nodeSize = normalizeNodeSize(info.size);
  const width = Math.round(210 * nodeSize.width);
  const height = Math.round(138 * nodeSize.height);
  const contentScale = clamp(Math.min(nodeSize.width, nodeSize.height), 0.82, 1.24);
  const compact = nodeSize.width < 0.95 || nodeSize.height < 0.95;
  const veryCompact = nodeSize.width < 0.86 || nodeSize.height < 0.86;
  const spacious = nodeSize.width > 1.18 && nodeSize.height > 1.06;

  const padding = Math.round(clamp(12 * contentScale, 8, 16));
  const headerGap = Math.round(clamp(8 * contentScale, 5, 12));
  const iconBox = Math.round(clamp(32 * contentScale, 24, 40));
  const iconSize = Math.round(clamp(15 * contentScale, 11, 19));

  const titleFont = Math.round(clamp(14 * contentScale, 11, 17));
  const categoryFont = Math.round(clamp(10 * contentScale, 9, 12));
  const bodyFont = Math.round(clamp(11 * contentScale, 9, 14));
  const bodyLineHeight = Math.round(clamp(bodyFont * 1.32, 12, 18));
  const badgeFont = Math.round(clamp(10 * contentScale, 8, 12));
  const progressHeight = Math.round(clamp(4 * contentScale, 2, 6));
  const descriptionLines = veryCompact ? 1 : compact ? 2 : spacious ? 3 : 2;
  const statusLabel = veryCompact
    ? statusMeta.label.replace("In Planning", "Planning").replace("Being Fixed", "Fixing")
    : statusMeta.label;
  const handleConnectionCounts = info.handleConnectionCounts ?? { top: 0, right: 0, bottom: 0, left: 0 };

  return (
    <div
      className={cn(
        "border bg-board-950/95 shadow-lg backdrop-blur overflow-hidden",
        info.shape === "pill" && "rounded-3xl",
        info.shape === "square" && "rounded-md",
        (!info.shape || info.shape === "rounded") && "rounded-xl",
        selected || info.selected ? "border-accent-300/70 shadow-glow" : "border-slate-700/80"
      )}
      style={{ boxShadow: `0 0 24px ${displayColor}2e`, width, height, padding }}
    >
      {handlePositions.map((handle) => (
        <Handle
          key={`target-${handle.id}`}
          type="target"
          id={handle.id}
          position={handle.position}
          className={cn(
            "warmap-connection-handle warmap-connection-handle-target",
            handleConnectionCounts[handle.id as HandleSide] > 0 && "warmap-connection-handle-connected",
          )}
          style={handleConnectionCounts[handle.id as HandleSide] > 0 ? connectedHandleStyle : hiddenHandleStyle}
        />
      ))}
      {handlePositions.map((handle) => (
        <Handle
          key={`source-${handle.id}`}
          type="source"
          id={handle.id}
          position={handle.position}
          className={cn(
            "warmap-connection-handle warmap-connection-handle-source",
            handleConnectionCounts[handle.id as HandleSide] > 0 && "warmap-connection-handle-connected",
          )}
          style={handleConnectionCounts[handle.id as HandleSide] > 0 ? connectedHandleStyle : handleStyle}
        />
      ))}
      <div className="mb-2 flex items-start justify-between" style={{ gap: headerGap }}>
        <div className="flex min-w-0 items-center" style={{ gap: headerGap }}>
          <div
            className="flex shrink-0 items-center justify-center rounded border"
            style={{
              borderColor: `${displayColor}99`,
              background: `${displayColor}1f`,
              color: displayColor,
              width: iconBox,
              height: iconBox,
            }}
          >
            <Icon size={iconSize} />
          </div>
          <div className="min-w-0">
            <div
              className="truncate font-semibold text-slate-100"
              style={{ fontSize: titleFont, lineHeight: `${Math.round(titleFont * 1.15)}px` }}
            >
              {info.title}
            </div>
            <div
              className="truncate uppercase text-slate-500"
              style={{ fontSize: categoryFont, lineHeight: `${Math.round(categoryFont * 1.2)}px` }}
            >
              {info.category}
            </div>
          </div>
        </div>
      </div>
      <div
        className="text-slate-400"
        style={{
          fontSize: bodyFont,
          lineHeight: `${bodyLineHeight}px`,
          minHeight: descriptionLines * bodyLineHeight,
          display: "-webkit-box",
          WebkitBoxOrient: "vertical",
          WebkitLineClamp: descriptionLines,
          overflow: "hidden",
        }}
      >
        {info.description}
      </div>
      <div
        className={cn("mt-2 grid", compact ? "grid-cols-1" : "grid-cols-2")}
        style={{ gap: clamp(Math.round(8 * contentScale), 4, 10), fontSize: badgeFont }}
      >
        <span className="rounded bg-board-800 text-slate-400" style={{ padding: `${clamp(Math.round(4 * contentScale), 2, 5)}px ${clamp(Math.round(8 * contentScale), 5, 10)}px` }}>
          {info.linkedCount} links
        </span>
        <span
          className={cn("inline-flex min-w-0 items-center rounded bg-board-800", statusMeta.className)}
          style={{
            gap: clamp(Math.round(4 * contentScale), 2, 6),
            padding: `${clamp(Math.round(4 * contentScale), 2, 5)}px ${clamp(Math.round(8 * contentScale), 5, 10)}px`,
          }}
        >
          <StatusIcon size={Math.round(clamp(11 * contentScale, 9, 14))} />
          <span className="truncate">{statusLabel}</span>
          {(info.statusSymbol === "problems" || info.statusSymbol === "fixing") && info.problemCount > 0 ? ` (${info.problemCount})` : ""}
        </span>
      </div>
      <div className="mt-2 overflow-hidden rounded-full bg-slate-800" style={{ height: progressHeight }}>
        <div className="h-full rounded-full" style={{ width: `${info.progress}%`, background: displayColor }} />
      </div>
    </div>
  );
}

const handleStyle: CSSProperties = {
  width: HANDLE_HIT_SIZE,
  height: HANDLE_HIT_SIZE,
  background: "transparent",
  border: "none",
  borderRadius: 999,
};

const hiddenHandleStyle: CSSProperties = {
  ...handleStyle,
  opacity: 0,
};

const connectedHandleStyle: CSSProperties = {
  ...handleStyle,
  opacity: 1,
};
