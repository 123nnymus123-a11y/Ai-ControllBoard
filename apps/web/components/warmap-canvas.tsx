"use client";

import {
  Background,
  BackgroundVariant,
  BaseEdge,
  ConnectionMode,
  Controls,
  MiniMap,
  ReactFlow,
  useEdgesState,
  useNodesState,
  type Connection,
  type ConnectionLineComponentProps,
  type Edge,
  type EdgeChange,
  type NodeChange,
  type Node,
  type ReactFlowInstance,
} from "@xyflow/react";
import { Construction, Magnet, Maximize2, Plus, Redo2, Scan, Undo2, X } from "lucide-react";
import type { CSSProperties, MutableRefObject } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ControlButton } from "@/components/control-button";
import { WarMapNodeCard } from "@/components/warmap-node-card";
import { editableWarMapViewIds, type WarMapEdge, type WarMapNode, type WarMapView, type WarMapViewId } from "@/lib/types";
import {
  AUTO_BRIDGE_EDGE_DISTANCE,
  collectAutoBridgeCandidates,
  collectTouchingParentAssignments,
  getNodeBounds,
  NODE_ALIGNMENT_SNAP_RADIUS,
  type NodeBounds,
} from "@/lib/warmap-geometry";
import { useWarRoomStore } from "@/lib/store";

const nodeTypes = { warmap: WarMapNodeCard };
const edgeTypes = { warmapFreehand: WarMapFreehandEdge };
const FREEHAND_GRID_GAP = 96;
const FREEHAND_NODE_SNAP_RADIUS = 64;
const NODE_SNAP_GRID_GAP = 18;
const PASTE_OFFSET = 48;
const FREEHAND_EDGE_INTERACTION_WIDTH = 31;
const SMOOTHSTEP_EDGE_INTERACTION_WIDTH = 34;

type RipplePoint = {
  x: number;
  y: number;
  clientX: number;
  clientY: number;
};

type FreehandConnectionDraft = {
  active: boolean;
  points: Array<{ x: number; y: number }>;
};

type FreehandConnectionLineProps = ConnectionLineComponentProps & {
  freehand: boolean;
  draftRef: MutableRefObject<FreehandConnectionDraft>;
};

type CopiedWarMapSelection = {
  nodes: WarMapNode[];
  edges: WarMapEdge[];
};

type HandleSide = "top" | "right" | "bottom" | "left";

type SnapGuide = {
  axis: "x" | "y";
  value: number;
};

type SnapResult = {
  position: { x: number; y: number };
  guides: SnapGuide[];
};

function inferHandleByDirection(
  from: { x: number; y: number },
  to: { x: number; y: number },
): HandleSide {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.abs(dx) > Math.abs(dy)) return dx >= 0 ? "right" : "left";
  return dy >= 0 ? "bottom" : "top";
}

const warmapEdgeStyle = {
  stroke: "rgb(var(--accent))",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
};

function snapToNodeGrid(position: { x: number; y: number }) {
  return {
    x: Math.round(position.x / NODE_SNAP_GRID_GAP) * NODE_SNAP_GRID_GAP,
    y: Math.round(position.y / NODE_SNAP_GRID_GAP) * NODE_SNAP_GRID_GAP,
  };
}

function boundsWithPosition(
  node: Pick<WarMapNode, "position" | "size">,
  position: { x: number; y: number },
) {
  return getNodeBounds({ ...node, position });
}

function snapAxisToNodes(
  movingValues: Array<{ value: number }>,
  targetValues: Array<{ value: number }>,
) {
  let nearest: { delta: number; value: number; distance: number } | undefined;

  for (const moving of movingValues) {
    for (const target of targetValues) {
      const delta = target.value - moving.value;
      const distance = Math.abs(delta);
      if (distance <= NODE_ALIGNMENT_SNAP_RADIUS && (!nearest || distance < nearest.distance)) {
        nearest = { delta, value: target.value, distance };
      }
    }
  }

  return nearest;
}

function snapNodePosition(
  position: { x: number; y: number },
  node: Pick<WarMapNode, "position" | "size">,
  otherNodes: Array<Pick<WarMapNode, "position" | "size">>,
): SnapResult {
  const gridPosition = snapToNodeGrid(position);
  const movingBounds = boundsWithPosition(node, gridPosition);
  const targetBounds = otherNodes.map(getNodeBounds);

  const xSnap = snapAxisToNodes(
    [
      { value: movingBounds.left },
      { value: movingBounds.center.x },
      { value: movingBounds.right },
    ],
    targetBounds.flatMap((bounds) => [
      { value: bounds.left },
      { value: bounds.center.x },
      { value: bounds.right },
    ]),
  );

  const ySnap = snapAxisToNodes(
    [
      { value: movingBounds.top },
      { value: movingBounds.center.y },
      { value: movingBounds.bottom },
    ],
    targetBounds.flatMap((bounds) => [
      { value: bounds.top },
      { value: bounds.center.y },
      { value: bounds.bottom },
    ]),
  );

  return {
    position: {
      x: Math.round(gridPosition.x + (xSnap?.delta ?? 0)),
      y: Math.round(gridPosition.y + (ySnap?.delta ?? 0)),
    },
    guides: [
      ...(xSnap ? [{ axis: "x" as const, value: xSnap.value }] : []),
      ...(ySnap ? [{ axis: "y" as const, value: ySnap.value }] : []),
    ],
  };
}

function oppositeHandle(side: HandleSide): HandleSide {
  if (side === "top") return "bottom";
  if (side === "right") return "left";
  if (side === "bottom") return "top";
  return "right";
}

function inferFacingHandles(
  sourceNode: WarMapNode,
  targetNode: WarMapNode,
  waypoints?: WarMapEdge["waypoints"],
) {
  const sourceBounds = getNodeBounds(sourceNode);
  const targetBounds = getNodeBounds(targetNode);
  if (waypoints?.length) {
    const sourceHandle = inferHandleByDirection(sourceBounds.center, waypoints[0]);
    const targetHandle = inferHandleByDirection(targetBounds.center, waypoints[waypoints.length - 1]);
    return { sourceHandle, targetHandle };
  }

  const dx = targetBounds.center.x - sourceBounds.center.x;
  const dy = targetBounds.center.y - sourceBounds.center.y;
  const horizontalBias = Math.abs(dx) / Math.max(1, (sourceBounds.width + targetBounds.width) / 2);
  const verticalBias = Math.abs(dy) / Math.max(1, (sourceBounds.height + targetBounds.height) / 2);
  const sourceHandle =
    horizontalBias >= verticalBias
      ? dx >= 0
        ? "right"
        : "left"
      : dy >= 0
        ? "bottom"
        : "top";

  return { sourceHandle, targetHandle: oppositeHandle(sourceHandle) };
}

function routeEdgeBetweenNodes(edge: WarMapEdge, sourceNode?: WarMapNode, targetNode?: WarMapNode) {
  if (!sourceNode || !targetNode) {
    return {
      sourceHandle: edge.sourceHandle,
      targetHandle: edge.targetHandle,
    };
  }

  const inferred = inferFacingHandles(sourceNode, targetNode, edge.waypoints);
  return {
    sourceHandle: edge.sourceHandle ?? inferred.sourceHandle,
    targetHandle: edge.targetHandle ?? inferred.targetHandle,
  };
}

function snapToFreehandDot(point: { x: number; y: number }) {
  return {
    x: Math.round(point.x / FREEHAND_GRID_GAP) * FREEHAND_GRID_GAP,
    y: Math.round(point.y / FREEHAND_GRID_GAP) * FREEHAND_GRID_GAP,
  };
}

function samePoint(a: { x: number; y: number }, b: { x: number; y: number }) {
  return a.x === b.x && a.y === b.y;
}

function pointDistance(a: { x: number; y: number }, b: { x: number; y: number }) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function appendFreehandPoint(
  points: Array<{ x: number; y: number }>,
  nextPoint: { x: number; y: number },
) {
  const previous = points[points.length - 1];
  if (!previous || !samePoint(previous, nextPoint)) points.push(nextPoint);
}

function pointsToSvgPath(points: Array<{ x: number; y: number }>) {
  if (!points.length) return "";
  return points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`)
    .join(" ");
}

function normalizeWaypoints(
  waypoints: WarMapEdge["waypoints"],
  source: { x: number; y: number },
  target: { x: number; y: number },
) {
  return (waypoints ?? []).filter(
    (point) =>
      pointDistance(point, source) > FREEHAND_NODE_SNAP_RADIUS &&
      pointDistance(point, target) > FREEHAND_NODE_SNAP_RADIUS,
  );
}

function WarMapFreehandEdge({
  sourceX,
  sourceY,
  targetX,
  targetY,
  style,
  markerEnd,
  data,
}: {
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
  style?: CSSProperties;
  markerEnd?: string;
  data?: { waypoints?: WarMapEdge["waypoints"] };
}) {
  const source = { x: sourceX, y: sourceY };
  const target = { x: targetX, y: targetY };
  const waypoints = normalizeWaypoints(data?.waypoints, source, target);
  const path = pointsToSvgPath([source, ...waypoints, target]);

  return (
    <BaseEdge
      path={path}
      style={style}
      markerEnd={markerEnd}
      interactionWidth={FREEHAND_EDGE_INTERACTION_WIDTH}
    />
  );
}

function FreehandConnectionLine({
  freehand,
  draftRef,
  fromX,
  fromY,
  toX,
  toY,
  toNode,
}: FreehandConnectionLineProps) {
  if (!freehand) {
    return (
      <path
        d={`M ${fromX} ${fromY} L ${toX} ${toY}`}
        fill="none"
        stroke="rgb(var(--accent))"
        strokeLinecap="round"
        strokeWidth={2}
        strokeDasharray="8 8"
      />
    );
  }

  const liveTarget = { x: toX, y: toY };
  const snappedTarget = snapToFreehandDot(liveTarget);
  if (draftRef.current.active && !toNode) appendFreehandPoint(draftRef.current.points, snappedTarget);
  const target = toNode ? liveTarget : snappedTarget;

  const path = pointsToSvgPath([
    { x: fromX, y: fromY },
    ...normalizeWaypoints(draftRef.current.points, { x: fromX, y: fromY }, target),
    target,
  ]);

  return (
    <g>
      <path
        d={path}
        fill="none"
        stroke="rgb(var(--accent) / 0.2)"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={12}
      />
      <path
        d={path}
        fill="none"
        stroke="rgb(var(--accent))"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={3}
      />
    </g>
  );
}

export function WarMapCanvas() {
  const project = useWarRoomStore((state) => state.project);
  const warMapViews = useWarRoomStore((state) => state.warMapViews);
  const activeWarMapViewId = useWarRoomStore((state) => state.activeWarMapViewId);
  const warmapNodes = useWarRoomStore((state) => state.nodes);
  const warmapEdges = useWarRoomStore((state) => state.edges);
  const notes = useWarRoomStore((state) => state.notes);
  const tasks = useWarRoomStore((state) => state.tasks);
  const decisions = useWarRoomStore((state) => state.decisions);
  const selectedNodeId = useWarRoomStore((state) => state.selectedNodeId);
  const layout = useWarRoomStore((state) => state.layout);
  const warmapDepthPattern = useWarRoomStore((state) => state.warmapDepthPattern);
  const isSnapEnabled = useWarRoomStore((state) => state.warmapSnapEnabled);
  const warmapViewports = useWarRoomStore((state) => state.warmapViewports);
  const selectNode = useWarRoomStore((state) => state.selectNode);
  const setActiveWarMapView = useWarRoomStore((state) => state.setActiveWarMapView);
  const setWarmapSnapEnabled = useWarRoomStore((state) => state.setWarmapSnapEnabled);
  const setWarmapViewport = useWarRoomStore((state) => state.setWarmapViewport);
  const setNodePosition = useWarRoomStore((state) => state.setNodePosition);
  const setNodeParent = useWarRoomStore((state) => state.setNodeParent);
  const setSelectedNodes = useWarRoomStore((state) => state.setSelectedNodes);
  const deleteNode = useWarRoomStore((state) => state.deleteNode);
  const addStoreEdge = useWarRoomStore((state) => state.addEdge);
  const deleteStoreEdge = useWarRoomStore((state) => state.deleteEdge);
  const addNode = useWarRoomStore((state) => state.addNode);
  const pasteNodes = useWarRoomStore((state) => state.pasteNodes);
  const hidePanel = useWarRoomStore((state) => state.hidePanel);
  const setFullscreenPanel = useWarRoomStore((state) => state.setFullscreenPanel);
  const pushHistory = useWarRoomStore((state) => state.pushHistory);
  const undo = useWarRoomStore((state) => state.undo);
  const redo = useWarRoomStore((state) => state.redo);
  const undoStack = useWarRoomStore((state) => state.undoStack);
  const redoStack = useWarRoomStore((state) => state.redoStack);
  const canvasRef = useRef<HTMLElement | null>(null);
  const flowRef = useRef<ReactFlowInstance | null>(null);
  const canvasActiveRef = useRef(false);
  const freehandConnectionRef = useRef<FreehandConnectionDraft>({ active: false, points: [] });
  const [isFreehandConnection, setIsFreehandConnection] = useState(false);
  const [ripplePoints, setRipplePoints] = useState<RipplePoint[]>([]);
  const ripplePointsRef = useRef<RipplePoint[]>([]);
  const [isRippling, setIsRippling] = useState(false);
  const [rippleSelectedIds, setRippleSelectedIds] = useState<string[]>([]);
  const [snapGuides, setSnapGuides] = useState<SnapGuide[]>([]);
  const copiedSelectionRef = useRef<CopiedWarMapSelection | null>(null);
  const pasteCountRef = useRef(0);
  const groupDragRef = useRef<{
    anchorId: string;
    anchorStart: { x: number; y: number };
    startPositions: Map<string, { x: number; y: number }>;
  } | null>(null);

  const activeView = warMapViews.find((view) => view.id === activeWarMapViewId) ?? warMapViews[0];
  const isEditableView = (editableWarMapViewIds as readonly WarMapViewId[]).includes(activeWarMapViewId);
  const activeViewNodes = useMemo(
    () => warmapNodes.filter((node) => node.viewId === activeWarMapViewId),
    [activeWarMapViewId, warmapNodes],
  );
  const nodeById = useMemo(
    () => new Map(activeViewNodes.map((node) => [node.id, node])),
    [activeViewNodes],
  );
  const visibleWarmapNodes = useMemo(() => activeViewNodes, [activeViewNodes]);
  const breadcrumb = useMemo(
    () => activeView?.title ?? "Overview",
    [activeView?.title],
  );

  const flowNodes = useMemo<Node[]>(
    () =>
      visibleWarmapNodes.map((node) => {
        const nodeTasks = tasks.filter((task) => task.linkedNodeId === node.id || node.linkedTaskIds.includes(task.id));
        const done = nodeTasks.filter((task) => task.status === "Done").length;
        const blocked = nodeTasks.filter((task) => task.status === "Blocked").length;
        const inProgress = nodeTasks.filter((task) => task.status === "In Progress").length;
        const semanticLinkCount = new Set([...node.linkedNoteIds, ...node.linkedTaskIds, ...node.linkedDecisionIds]).size;
        const warmapLinkCount = warmapEdges.filter(
          (edge) => edge.viewId === activeWarMapViewId && (edge.source === node.id || edge.target === node.id),
        ).length;
        const connectedSides = warmapEdges.reduce(
          (counts, edge) => {
            if (edge.viewId !== activeWarMapViewId) return counts;
            if (edge.source === node.id) {
              const sourceHandle = edge.sourceHandle ?? "right";
              counts[sourceHandle as keyof typeof counts] += 1;
            }
            if (edge.target === node.id) {
              const targetHandle = edge.targetHandle ?? "left";
              counts[targetHandle as keyof typeof counts] += 1;
            }
            return counts;
          },
          { top: 0, right: 0, bottom: 0, left: 0 },
        );
        const normalizedStatus = node.status === "Complete" ? "Completed" : node.status === "Blocked" ? "Has problems" : node.status;
        const statusSymbol =
          normalizedStatus === "Completed" || (nodeTasks.length > 0 && done === nodeTasks.length)
            ? "completed"
            : normalizedStatus === "Being fixed" || (blocked > 0 && inProgress > 0)
              ? "fixing"
              : normalizedStatus === "Has problems" || blocked > 0
                ? "problems"
                : normalizedStatus === "Active" || normalizedStatus === "Under construction" || inProgress > 0
                  ? "active"
                  : "planning";
        return {
          id: node.id,
          type: "warmap",
          position: node.position,
          selected: selectedNodeId === node.id || rippleSelectedIds.includes(node.id),
          data: {
            title: node.title,
            description: node.description,
            category: node.category,
            status: node.status,
            shape: node.shape,
            size: node.size,
            color: node.color,
            icon: node.icon,
            statusSymbol,
            problemCount: blocked,
            linkedCount:
              semanticLinkCount +
              notes.filter((note) => note.linkedNodeIds.includes(node.id)).length +
              decisions.filter((decision) => decision.linkedNodeId === node.id).length +
              warmapLinkCount,
            handleConnectionCounts: connectedSides,
            progress: nodeTasks.length ? Math.round((done / nodeTasks.length) * 100) : 0,
            selected: selectedNodeId === node.id || rippleSelectedIds.includes(node.id)
          }
        };
      }),
    [activeWarMapViewId, decisions, notes, rippleSelectedIds, selectedNodeId, tasks, visibleWarmapNodes, warmapEdges]
  );

  const flowEdges = useMemo<Edge[]>(
    () =>
      warmapEdges
        .filter((edge) => edge.viewId === activeWarMapViewId)
        .map((edge) => {
          const sourceNode = nodeById.get(edge.source);
          const targetNode = nodeById.get(edge.target);
          const { sourceHandle, targetHandle } = routeEdgeBetweenNodes(edge, sourceNode, targetNode);

          return {
            id: edge.id,
            source: edge.source,
            target: edge.target,
            sourceHandle,
            targetHandle,
            label: edge.label,
            type: edge.waypoints?.length ? "warmapFreehand" : "smoothstep",
            animated: true,
            zIndex: 10,
            interactionWidth: SMOOTHSTEP_EDGE_INTERACTION_WIDTH,
            data: { waypoints: edge.waypoints },
            style: { ...warmapEdgeStyle, strokeWidth: 2.2 },
          };
        })
        .filter((edge) => nodeById.has(edge.source) && nodeById.has(edge.target)),
    [activeWarMapViewId, nodeById, warmapEdges]
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(flowNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(flowEdges);

  useEffect(() => setNodes(flowNodes), [flowNodes, setNodes]);
  useEffect(() => setEdges(flowEdges), [flowEdges, setEdges]);
  useEffect(() => {
    const ids = rippleSelectedIds.length
      ? rippleSelectedIds
      : selectedNodeId
        ? [selectedNodeId]
        : [];
    setSelectedNodes(ids);
  }, [rippleSelectedIds, selectedNodeId, setSelectedNodes]);
  useEffect(() => {
    if (!isEditableView) return;

    const parentAssignments = collectTouchingParentAssignments(activeViewNodes);
    for (const node of activeViewNodes) {
      const desiredParentId = parentAssignments.get(node.id);
      if ((node.parentNodeId ?? undefined) !== desiredParentId) {
        setNodeParent(node.id, desiredParentId);
      }
    }
  }, [activeViewNodes, isEditableView, setNodeParent]);

  const displayEdges = useMemo(
    () =>
      edges.map((edge) =>
        edge.selected
          ? { ...edge, style: { ...warmapEdgeStyle, stroke: "rgb(var(--special))", strokeWidth: 2.5 } }
          : edge,
      ),
    [edges],
  );

  const copySelection = useCallback(() => {
    const selectedIds = rippleSelectedIds.length
      ? rippleSelectedIds
      : selectedNodeId
        ? [selectedNodeId]
        : [];
    if (!selectedIds.length) return;

    const selectedSet = new Set(selectedIds);
    const copiedNodes = visibleWarmapNodes.filter((node) => selectedSet.has(node.id));
    const copiedEdges = warmapEdges.filter(
      (edge) =>
        edge.viewId === activeWarMapViewId &&
        selectedSet.has(edge.source) &&
        selectedSet.has(edge.target),
    );

    if (!copiedNodes.length) return;
    copiedSelectionRef.current = {
      nodes: copiedNodes,
      edges: copiedEdges,
    };
  }, [activeWarMapViewId, rippleSelectedIds, selectedNodeId, visibleWarmapNodes, warmapEdges]);

  const pasteSelection = useCallback(() => {
    const copied = copiedSelectionRef.current;
    if (!copied?.nodes.length) return;

    pasteCountRef.current += 1;
    const pastedIds = pasteNodes({
      nodes: copied.nodes,
      edges: copied.edges,
      targetViewId: "overview",
      offset: {
        x: PASTE_OFFSET * pasteCountRef.current,
        y: PASTE_OFFSET * pasteCountRef.current,
      },
    });

    if (!pastedIds.length) return;
    setActiveWarMapView("overview");
    window.setTimeout(() => {
      setRippleSelectedIds(pastedIds);
      selectNode(pastedIds[0]);
    }, 0);
  }, [pasteNodes, selectNode, setActiveWarMapView]);

  const fitWarMapView = useCallback(() => {
    flowRef.current?.fitView({ padding: 0.2, duration: 200 });
  }, []);

  const toggleSnapMode = useCallback(() => {
    setWarmapSnapEnabled(!isSnapEnabled);
    setSnapGuides([]);
  }, [isSnapEnabled, setWarmapSnapEnabled]);

  const addNodeAtViewportCenter = useCallback(() => {
    const canvasRect = canvasRef.current?.getBoundingClientRect();
    const flow = flowRef.current;
    if (!canvasRect || !flow) {
      addNode();
      return;
    }

    const screenCenter = {
      x: canvasRect.left + canvasRect.width / 2,
      y: canvasRect.top + canvasRect.height / 2,
    };
    const flowCenter = flow.screenToFlowPosition(screenCenter);

    addNode({ position: { x: Math.round(flowCenter.x), y: Math.round(flowCenter.y) } });
  }, [addNode]);

  const deleteSelection = useCallback(() => {
    const selectedNodeIds = new Set([
      ...rippleSelectedIds,
      ...nodes.filter((node) => node.selected).map((node) => node.id),
      ...(selectedNodeId ? [selectedNodeId] : []),
    ]);
    const selectedEdgeIds = edges
      .filter((edge) => edge.selected && !selectedNodeIds.has(edge.source) && !selectedNodeIds.has(edge.target))
      .map((edge) => edge.id);

    if (!selectedNodeIds.size && !selectedEdgeIds.length) return;

    selectedEdgeIds.forEach((edgeId) => deleteStoreEdge(edgeId));
    selectedNodeIds.forEach((nodeId) => deleteNode(nodeId));
    setRippleSelectedIds([]);
    selectNode(undefined);
  }, [deleteNode, deleteStoreEdge, edges, nodes, rippleSelectedIds, selectNode, selectedNodeId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const viewport = warmapViewports[activeWarMapViewId];
      if (viewport) {
        void flowRef.current?.setViewport(viewport, { duration: 0 });
      } else {
        void flowRef.current?.fitView({ padding: 0.2, duration: 180 });
      }
    }, 80);
    return () => window.clearTimeout(timer);
  }, [activeWarMapViewId, layout.fullscreenPanelId, layout.hiddenPanelIds, layout.panels.activity.size, layout.panels.notebook.size, layout.panels.planning.size, layout.panels.nodeDetail.size, warmapViewports]);

  useEffect(() => {
    setRippleSelectedIds([]);
    setSnapGuides([]);
    selectNode(undefined);
  }, [activeWarMapViewId, selectNode]);

  useEffect(() => {
    function updateCanvasActive(event: globalThis.PointerEvent) {
      const target = event.target;
      canvasActiveRef.current = target instanceof globalThis.Node && Boolean(canvasRef.current?.contains(target));
    }

    window.addEventListener("pointerdown", updateCanvasActive, true);
    return () => window.removeEventListener("pointerdown", updateCanvasActive, true);
  }, []);

  useEffect(() => {
    window.addEventListener("dev-warroom:warmap-fit", fitWarMapView);
    window.addEventListener("dev-warroom:warmap-toggle-snap", toggleSnapMode);
    return () => {
      window.removeEventListener("dev-warroom:warmap-fit", fitWarMapView);
      window.removeEventListener("dev-warroom:warmap-toggle-snap", toggleSnapMode);
    };
  }, [fitWarMapView, toggleSnapMode]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const isEditable =
        target?.isContentEditable ||
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT";

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "c") {
        if (isEditable) return;
        event.preventDefault();
        copySelection();
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "v") {
        if (isEditable) return;
        event.preventDefault();
        pasteSelection();
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.key === "z" && !event.shiftKey) {
        if (isEditable) return;
        event.preventDefault();
        undo();
        return;
      }
      if ((event.ctrlKey || event.metaKey) && (event.key === "y" || (event.key === "z" && event.shiftKey))) {
        if (isEditable) return;
        event.preventDefault();
        redo();
        return;
      }
      if (!canvasActiveRef.current || isEditable || event.ctrlKey || event.metaKey || event.altKey) return;

      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        deleteSelection();
        return;
      }

      if (event.key.toLowerCase() === "n") {
        event.preventDefault();
        addNodeAtViewportCenter();
        return;
      }

      if (event.key.toLowerCase() === "f") {
        event.preventDefault();
        fitWarMapView();
        return;
      }

      if (event.key.toLowerCase() === "s") {
        event.preventDefault();
        toggleSnapMode();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [addNodeAtViewportCenter, copySelection, deleteSelection, fitWarMapView, pasteSelection, redo, toggleSnapMode, undo]);

  useEffect(() => {
    function syncModifier(event: KeyboardEvent) {
      setIsFreehandConnection(event.ctrlKey || event.metaKey);
    }

    function clearModifier() {
      setIsFreehandConnection(false);
    }

    window.addEventListener("keydown", syncModifier);
    window.addEventListener("keyup", syncModifier);
    window.addEventListener("blur", clearModifier);
    return () => {
      window.removeEventListener("keydown", syncModifier);
      window.removeEventListener("keyup", syncModifier);
      window.removeEventListener("blur", clearModifier);
    };
  }, []);

  const canConnectNodes = useCallback(
    (connection: Pick<Connection, "source" | "target">) => {
      if (!connection.source || !connection.target) return false;
      if (connection.source === connection.target) return false;

      const sourceNode = nodeById.get(connection.source);
      const targetNode = nodeById.get(connection.target);
      if (!sourceNode || !targetNode) return false;
      if (sourceNode.viewId !== activeWarMapViewId || targetNode.viewId !== activeWarMapViewId) return false;
      if (sourceNode.viewId !== targetNode.viewId) return false;

      return true;
    },
    [activeWarMapViewId, nodeById],
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      if (!canConnectNodes(connection)) return;
      const freehandWaypoints = freehandConnectionRef.current.points;
      const waypoints = freehandWaypoints.length > 0 ? freehandWaypoints : undefined;
      const selectedNodeIds = rippleSelectedIds.length > 1
        ? rippleSelectedIds
        : selectedNodeId
          ? [selectedNodeId]
          : [];
      const fanOutSource = selectedNodeIds.includes(connection.source ?? "") && !selectedNodeIds.includes(connection.target ?? "")
        ? selectedNodeIds
        : null;
      const fanOutTarget = selectedNodeIds.includes(connection.target ?? "") && !selectedNodeIds.includes(connection.source ?? "")
        ? selectedNodeIds
        : null;

      if (fanOutSource || fanOutTarget) {
        const sourceIds = fanOutSource ?? [connection.source];
        const targetIds = fanOutTarget ?? [connection.target];

        for (const sourceId of sourceIds) {
          for (const targetId of targetIds) {
            if (!sourceId || !targetId || sourceId === targetId) continue;

            const sourceNode = nodeById.get(sourceId);
            const targetNode = nodeById.get(targetId);
            const routed = routeEdgeBetweenNodes(
              {
                id: "",
                viewId: activeWarMapViewId,
                source: sourceId,
                target: targetId,
                waypoints,
              },
              sourceNode,
              targetNode,
            );

            addStoreEdge(
              sourceId,
              targetId,
              routed.sourceHandle ?? undefined,
              routed.targetHandle ?? undefined,
              waypoints,
            );
          }
        }

        return;
      }

      if (connection.source && connection.target) {
        const sourceNode = nodeById.get(connection.source);
        const targetNode = nodeById.get(connection.target);
        const routed = routeEdgeBetweenNodes(
          {
            id: "",
            viewId: activeWarMapViewId,
            source: connection.source,
            target: connection.target,
            waypoints,
          },
          sourceNode,
          targetNode,
        );
        const sourceHandle = connection.sourceHandle ?? routed.sourceHandle;
        const targetHandle = connection.targetHandle ?? routed.targetHandle;
        addStoreEdge(
          connection.source,
          connection.target,
          sourceHandle ?? undefined,
          targetHandle ?? undefined,
          waypoints,
        );
      }
    },
    [activeWarMapViewId, addStoreEdge, canConnectNodes, nodeById, rippleSelectedIds, selectedNodeId]
  );

  const onConnectStart = useCallback((event: MouseEvent | TouchEvent) => {
    const modifierPressed = "ctrlKey" in event ? event.ctrlKey || event.metaKey : false;
    freehandConnectionRef.current = { active: true, points: [] };
    setIsFreehandConnection(modifierPressed);
  }, []);

  const onConnectEnd = useCallback(() => {
    window.setTimeout(() => {
      freehandConnectionRef.current = { active: false, points: [] };
      setIsFreehandConnection(false);
    }, 0);
  }, []);

  const connectionLineComponent = useMemo(
    () =>
      function WarMapConnectionLine(props: ConnectionLineComponentProps) {
        return (
          <FreehandConnectionLine
            {...props}
            freehand={isFreehandConnection}
            draftRef={freehandConnectionRef}
          />
        );
      },
    [isFreehandConnection],
  );

  const handleEdgesChange = useCallback(
    (changes: EdgeChange[]) => {
      for (const change of changes) {
        if (change.type === "remove") deleteStoreEdge(change.id);
      }
      onEdgesChange(changes);
    },
    [deleteStoreEdge, onEdgesChange],
  );

  const handleNodesChange = useCallback(
    (changes: NodeChange[]) => {
      for (const change of changes) {
        if (change.type === "remove") {
          deleteNode(change.id);
          if (change.id === selectedNodeId) selectNode(undefined);
        }
      }
      onNodesChange(changes);
    },
    [deleteNode, onNodesChange, selectNode, selectedNodeId],
  );

  const finalizeRipple = useCallback(
    (points: RipplePoint[]) => {
      setIsRippling(false);
      if (points.length < 3 || !flowRef.current || !isEditableView) {
        setRipplePoints([]);
        return;
      }

      const flow = flowRef.current;
      const flowPath = points.map((point) =>
        flow.screenToFlowPosition({ x: point.clientX, y: point.clientY }),
      );

      const candidates = visibleWarmapNodes
        .map((node) => ({
          id: node.id,
          bounds: getNodeBounds(node),
        }))
        .filter((node) => nodeIntersectsPolygon(node.bounds, flowPath));

      if (!candidates.length) {
        ripplePointsRef.current = [];
        setRipplePoints([]);
        setRippleSelectedIds([]);
        selectNode(undefined);
        return;
      }

      setNodes((current) =>
        current.map((node) => ({ ...node, selected: candidates.some((candidate) => candidate.id === node.id) })),
      );

      setRippleSelectedIds(candidates.map((node) => node.id));
      selectNode(candidates[0].id);
      ripplePointsRef.current = [];
      setRipplePoints([]);
    },
    [isEditableView, selectNode, setNodes, visibleWarmapNodes],
  );

  const clearSelection = useCallback(() => {
    setRippleSelectedIds([]);
    selectNode(undefined);
  }, [selectNode]);

  const onPaneMouseDown = useCallback(
    (event: React.MouseEvent) => {
      if (event.button !== 2 || !isEditableView) return;
      event.preventDefault();
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      setRippleSelectedIds([]);
      setIsRippling(true);
      const firstPoint = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
        clientX: event.clientX,
        clientY: event.clientY,
      };
      ripplePointsRef.current = [firstPoint];
      setRipplePoints([firstPoint]);
    },
    [isEditableView],
  );

  useEffect(() => {
    if (!isRippling) return;

    const onMove = (event: MouseEvent) => {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      const next = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
        clientX: event.clientX,
        clientY: event.clientY,
      };
      const current = ripplePointsRef.current;
      const prev = current[current.length - 1];
      if (prev && Math.hypot(next.x - prev.x, next.y - prev.y) < 8) return;
      const merged = [...current, next];
      ripplePointsRef.current = merged;
      setRipplePoints(merged);
    };

    const onUp = () => {
      finalizeRipple(ripplePointsRef.current);
    };

    const preventContextMenu = (event: MouseEvent) => event.preventDefault();

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp, { once: true });
    window.addEventListener("contextmenu", preventContextMenu);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      window.removeEventListener("contextmenu", preventContextMenu);
    };
  }, [finalizeRipple, isRippling]);

  const onNodeDragStart = useCallback(
    (_: React.MouseEvent, node: Node) => {
      pushHistory();
      setSnapGuides([]);
      if (!rippleSelectedIds.includes(node.id) || rippleSelectedIds.length < 2) {
        groupDragRef.current = null;
        return;
      }
      const startPositions = new Map<string, { x: number; y: number }>();
      for (const item of nodes) {
        if (rippleSelectedIds.includes(item.id)) startPositions.set(item.id, { ...item.position });
      }
      groupDragRef.current = {
        anchorId: node.id,
        anchorStart: { ...node.position },
        startPositions,
      };
    },
    [nodes, pushHistory, rippleSelectedIds],
  );

  const getSnappedNodePosition = useCallback(
    (
      node: Node,
      position: { x: number; y: number },
      excludedNodeIds: Set<string>,
    ) => {
      const warmapNode = nodeById.get(node.id);
      if (!isSnapEnabled || !warmapNode) {
        return {
          position: { x: Math.round(position.x), y: Math.round(position.y) },
          guides: [],
        } satisfies SnapResult;
      }

      return snapNodePosition(
        position,
        warmapNode,
        visibleWarmapNodes.filter((item) => !excludedNodeIds.has(item.id)),
      );
    },
    [isSnapEnabled, nodeById, visibleWarmapNodes],
  );

  const onNodeDrag = useCallback(
    (_: React.MouseEvent, node: Node) => {
      const group = groupDragRef.current;
      if (!group || group.anchorId !== node.id) {
        const snapped = getSnappedNodePosition(node, node.position, new Set([node.id]));
        setSnapGuides(snapped.guides);
        setNodes((current) =>
          current.map((item) =>
            item.id === node.id
              ? { ...item, position: snapped.position }
              : item,
          ),
        );
        return;
      }

      const selectedIds = new Set(group.startPositions.keys());
      const snapped = getSnappedNodePosition(node, node.position, selectedIds);
      const dx = snapped.position.x - group.anchorStart.x;
      const dy = snapped.position.y - group.anchorStart.y;
      setSnapGuides(snapped.guides);
      setNodes((current) =>
        current.map((item) => {
          const start = group.startPositions.get(item.id);
          if (!start) return item;
          return {
            ...item,
            position: { x: Math.round(start.x + dx), y: Math.round(start.y + dy) },
            selected: true,
          };
        }),
      );
    },
    [getSnappedNodePosition, setNodes],
  );

  const onNodeDragStop = useCallback(
    (_: React.MouseEvent, node: Node) => {
      const group = groupDragRef.current;
      if (group && group.anchorId === node.id) {
        const selectedIds = new Set(group.startPositions.keys());
        const snapped = getSnappedNodePosition(node, node.position, selectedIds);
        const dx = snapped.position.x - group.anchorStart.x;
        const dy = snapped.position.y - group.anchorStart.y;
        group.startPositions.forEach((start, id) => {
          setNodePosition(id, { x: Math.round(start.x + dx), y: Math.round(start.y + dy) });
        });
        groupDragRef.current = null;
        setSnapGuides([]);
        return;
      }

      const snapped = getSnappedNodePosition(node, node.position, new Set([node.id]));
      setNodePosition(node.id, snapped.position);
      setSnapGuides([]);

      // Auto-bridge: if a currently unconnected node is dropped near a connected cluster,
      // splice it into every nearby edge segment.
      const nodeAlreadyConnected = warmapEdges.some(
        (edge) =>
          edge.viewId === activeWarMapViewId &&
          (edge.source === node.id || edge.target === node.id),
      );
      if (nodeAlreadyConnected) return;

      const droppedNode = nodeById.get(node.id);
      if (!droppedNode) return;

      const droppedBounds = getNodeBounds({
        position: snapped.position,
        size: droppedNode.size,
      });
      const droppedCenter = droppedBounds.center;

      const bridgeCandidates = collectAutoBridgeCandidates({
        droppedNodeId: node.id,
        droppedCenter,
        activeViewId: activeWarMapViewId,
        edges: warmapEdges,
        nodesById: nodeById,
        maxDistance: AUTO_BRIDGE_EDGE_DISTANCE,
      });

      if (!bridgeCandidates.length) return;

      const created = new Set<string>();
      for (const candidate of bridgeCandidates) {
        const sourceKey = `${candidate.sourceId}->${node.id}`;
        const targetKey = `${node.id}->${candidate.targetId}`;
        if (!created.has(sourceKey)) {
          created.add(sourceKey);
          if (!warmapEdges.some(
            (edge) =>
              edge.viewId === activeWarMapViewId &&
              edge.source === candidate.sourceId &&
              edge.target === node.id,
          )) {
            addStoreEdge(candidate.sourceId, node.id);
          }
        }
        if (!created.has(targetKey)) {
          created.add(targetKey);
          if (!warmapEdges.some(
            (edge) =>
              edge.viewId === activeWarMapViewId &&
              edge.source === node.id &&
              edge.target === candidate.targetId,
          )) {
            addStoreEdge(node.id, candidate.targetId);
          }
        }
      }
    },
    [activeWarMapViewId, addStoreEdge, getSnappedNodePosition, nodeById, setNodePosition, warmapEdges],
  );

  const ripplePath = useMemo(
    () => ripplePoints.map((point) => `${Math.round(point.x)},${Math.round(point.y)}`).join(" "),
    [ripplePoints],
  );

  const depthBackgrounds = useMemo(() => {
    if (warmapDepthPattern === "lines") {
      return [
        {
          key: "major-lines",
          variant: BackgroundVariant.Lines,
          gap: 144,
          size: 1.25,
          color: "rgb(var(--warmap-depth-major) / 0.42)",
        },
        {
          key: "minor-lines",
          variant: BackgroundVariant.Lines,
          gap: 24,
          size: 0.45,
          color: "rgb(var(--warmap-depth-minor) / 0.26)",
        },
      ];
    }

    if (warmapDepthPattern === "grid") {
      return [
        {
          key: "major-cross",
          variant: BackgroundVariant.Cross,
          gap: 120,
          size: 1.25,
          color: "rgb(var(--warmap-depth-major) / 0.44)",
        },
        {
          key: "minor-dots",
          variant: BackgroundVariant.Dots,
          gap: 18,
          size: 0.58,
          color: "rgb(var(--warmap-depth-minor) / 0.28)",
        },
      ];
    }

    return [
      {
        key: "major-dots",
        variant: BackgroundVariant.Dots,
        gap: 84,
        size: 1.05,
        color: "rgb(var(--warmap-depth-major) / 0.36)",
      },
      {
        key: "minor-dots",
        variant: BackgroundVariant.Dots,
        gap: 18,
        size: 0.62,
        color: "rgb(var(--warmap-depth-minor) / 0.30)",
      },
    ];
  }, [warmapDepthPattern]);

  const snapGuidePositions = useMemo(() => {
    const canvasRect = canvasRef.current?.getBoundingClientRect();
    const flow = flowRef.current;
    if (!isSnapEnabled || !canvasRect || !flow || snapGuides.length === 0) return [];

    return snapGuides
      .map((guide) => {
        const screenPoint =
          guide.axis === "x"
            ? flow.flowToScreenPosition({ x: guide.value, y: 0 })
            : flow.flowToScreenPosition({ x: 0, y: guide.value });
        return {
          axis: guide.axis,
          value: guide.axis === "x" ? screenPoint.x - canvasRect.left : screenPoint.y - canvasRect.top,
        };
      })
      .filter((guide) => Number.isFinite(guide.value));
  }, [isSnapEnabled, snapGuides]);

  return (
    <main ref={canvasRef} className="relative h-full min-h-0 bg-board-950" onContextMenu={(event) => event.preventDefault()} onMouseDown={onPaneMouseDown}>
      <div className="pointer-events-none absolute inset-x-3 top-3 z-30 flex flex-wrap items-start justify-between gap-2">
        <div className="pointer-events-auto flex min-w-[260px] max-w-full flex-1 items-center gap-2 overflow-x-auto rounded border border-slate-800 bg-board-900/90 px-3 py-2 backdrop-blur">
          <div className="min-w-[140px]">
            <div className="text-[11px] uppercase text-slate-500">WarMap Canvas</div>
            <div className="truncate text-sm font-semibold text-slate-100">{breadcrumb}</div>
          </div>
          <div className="mx-1 h-7 w-px shrink-0 bg-slate-800" />
          <ViewSwitcher
            activeViewId={activeWarMapViewId}
            views={warMapViews}
            onSelect={(viewId) => setActiveWarMapView(viewId)}
          />
          <div className="mx-1 h-7 w-px shrink-0 bg-slate-800" />
          <div className="hidden whitespace-nowrap text-[11px] text-slate-500 xl:block">{project.stage} / {project.progress}% progress</div>
          <div className="hidden whitespace-nowrap text-[11px] text-slate-500 2xl:block">{isEditableView ? "Right-click drag selects nodes / Ctrl+C copies" : "This map tab is reserved for a future build"}</div>
        </div>
        <div className="pointer-events-auto ml-auto flex max-w-full flex-nowrap items-center justify-end gap-2 overflow-x-auto">
          {isEditableView && (
            <>
              <span className="shrink-0 rounded bg-board-900/90 px-2 py-1 text-[11px] text-slate-500 backdrop-blur">
                {visibleWarmapNodes.length} nodes
              </span>
              <ControlButton variant="ghost" onClick={undo} disabled={undoStack.length === 0} title="Undo (Ctrl+Z)" className="shrink-0 px-3 disabled:cursor-not-allowed disabled:opacity-40">
                <Undo2 size={14} />
              </ControlButton>
              <ControlButton variant="ghost" onClick={redo} disabled={redoStack.length === 0} title="Redo (Ctrl+Y)" className="shrink-0 px-3 disabled:cursor-not-allowed disabled:opacity-40">
                <Redo2 size={14} />
              </ControlButton>
              <ControlButton onClick={addNodeAtViewportCenter} title="Add node to Overview" className="shrink-0 px-3">
                <Plus size={14} /> Node
              </ControlButton>
              <ControlButton variant="ghost" onClick={fitWarMapView} title="Fit Overview into view" className="shrink-0 px-3">
                <Scan size={14} /> Fit
              </ControlButton>
              <ControlButton
                variant={isSnapEnabled ? "default" : "ghost"}
                onClick={toggleSnapMode}
                aria-pressed={isSnapEnabled}
                title={isSnapEnabled ? "Turn snap mode off" : "Turn snap mode on"}
                className="shrink-0 px-3"
              >
                <Magnet size={14} /> Snap
              </ControlButton>
            </>
          )}
          <ControlButton variant="ghost" onClick={() => setFullscreenPanel("warmap")} title="Fullscreen WarMap" className="shrink-0 px-3">
            <Maximize2 size={14} />
          </ControlButton>
          <ControlButton variant="ghost" onClick={() => hidePanel("warmap")} title="Hide WarMap panel" className="shrink-0 px-3">
            <X size={14} />
          </ControlButton>
        </div>
      </div>
      {isEditableView ? (
        <ReactFlow
          nodes={nodes}
          edges={displayEdges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onNodesChange={handleNodesChange}
          onEdgesChange={handleEdgesChange}
          onConnect={onConnect}
          onConnectStart={onConnectStart}
          onConnectEnd={onConnectEnd}
          isValidConnection={canConnectNodes}
          connectionLineComponent={connectionLineComponent}
          connectionMode={ConnectionMode.Loose}
          connectionRadius={30}
          onInit={(instance) => {
            flowRef.current = instance;
            const viewport = warmapViewports[activeWarMapViewId];
            if (viewport) void instance.setViewport(viewport, { duration: 0 });
          }}
          onMoveEnd={(_event, viewport) =>
            setWarmapViewport(activeWarMapViewId, viewport)
          }
          onPaneClick={clearSelection}
          onNodeClick={(event, node) => {
            if (event.button !== 0) return;

            if (event.ctrlKey || event.metaKey) {
              setRippleSelectedIds((current) =>
                current.includes(node.id)
                  ? current.filter((id) => id !== node.id)
                  : [...current, node.id],
              );
              return;
            }

            setRippleSelectedIds([]);
            selectNode(node.id);
          }}
          onNodeDragStart={onNodeDragStart}
          onNodeDrag={onNodeDrag}
          onNodeDragStop={onNodeDragStop}
          panOnDrag={[0, 1]}
          fitView={!warmapViewports[activeWarMapViewId]}
          fitViewOptions={{ padding: 0.2 }}
        >
          {depthBackgrounds.map((layer) => (
            <Background
              key={layer.key}
              variant={layer.variant}
              gap={layer.gap}
              size={layer.size}
              color={layer.color}
            />
          ))}
          <MiniMap pannable zoomable nodeStrokeWidth={2} maskColor="rgb(var(--warmap-minimap-mask) / 0.78)" nodeColor="rgb(var(--warmap-minimap-node))" />
          <Controls />
        </ReactFlow>
      ) : (
        <div className="flex h-full min-h-0 items-center justify-center bg-board-950 px-6 text-center">
          <div className="rounded border border-dashed border-slate-700 bg-board-900/70 px-8 py-7">
            <Construction className="mx-auto mb-3 text-warning-200" size={32} />
            <div className="text-sm font-semibold text-slate-100">Under Construction</div>
            <div className="mt-1 text-xs text-slate-500">{breadcrumb} will get its own workspace later.</div>
          </div>
        </div>
      )}
      {snapGuidePositions.length > 0 && (
        <div className="pointer-events-none absolute inset-0 z-[15]">
          {snapGuidePositions.map((guide) =>
            guide.axis === "x" ? (
              <div
                key={`${guide.axis}-${guide.value}`}
                className="absolute top-0 h-full w-px bg-accent-300/65"
                style={{ left: guide.value, boxShadow: "0 0 12px rgb(var(--accent) / 0.5)" }}
              />
            ) : (
              <div
                key={`${guide.axis}-${guide.value}`}
                className="absolute left-0 h-px w-full bg-accent-300/65"
                style={{ top: guide.value, boxShadow: "0 0 12px rgb(var(--accent) / 0.5)" }}
              />
            ),
          )}
        </div>
      )}
      {isRippling && ripplePoints.length > 1 && (
        <svg className="pointer-events-none absolute inset-0 z-20 h-full w-full" aria-hidden="true">
          <polyline points={ripplePath} fill="none" stroke="rgb(var(--accent) / 0.18)" strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
          <polyline points={ripplePath} fill="none" stroke="rgb(var(--accent) / 0.95)" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="14 10" />
          <polyline points={ripplePath} fill="none" stroke="rgb(var(--slate-100) / 0.45)" strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="3 12" />
        </svg>
      )}
    </main>
  );
}

function ViewSwitcher({
  activeViewId,
  views,
  onSelect,
}: {
  activeViewId: WarMapViewId;
  views: WarMapView[];
  onSelect: (viewId: WarMapViewId) => void;
}) {
  return (
    <div className="flex items-center gap-1">
      {views.map((view) => (
        <button
          key={view.id}
          onClick={() => onSelect(view.id)}
          className={
            activeViewId === view.id
              ? "h-7 rounded border border-accent-400/35 bg-accent-400/10 px-2 text-[11px] font-medium text-accent-100"
              : "h-7 rounded border border-slate-800 bg-board-950/70 px-2 text-[11px] text-slate-400 hover:border-slate-600 hover:text-slate-100"
          }
          title={view.description}
        >
          {view.title}
        </button>
      ))}
    </div>
  );
}

function nodeIntersectsPolygon(bounds: NodeBounds, polygon: Array<{ x: number; y: number }>) {
  const points = [
    bounds.center,
    { x: bounds.left, y: bounds.top },
    { x: bounds.right, y: bounds.top },
    { x: bounds.right, y: bounds.bottom },
    { x: bounds.left, y: bounds.bottom },
  ];
  return points.some((point) => pointInPolygon(point, polygon));
}

function pointInPolygon(point: { x: number; y: number }, polygon: Array<{ x: number; y: number }>) {
  let inside = false;
  for (let index = 0, previousIndex = polygon.length - 1; index < polygon.length; previousIndex = index, index += 1) {
    const current = polygon[index];
    const previous = polygon[previousIndex];
    const crosses =
      current.y > point.y !== previous.y > point.y &&
      point.x < ((previous.x - current.x) * (point.y - current.y)) / (previous.y - current.y) + current.x;
    if (crosses) inside = !inside;
  }
  return inside;
}
