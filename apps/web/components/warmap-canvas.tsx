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
  type ReactFlowInstance
} from "@xyflow/react";
import { Construction, Magnet, Maximize2, Plus, Redo2, Scan, Undo2, X } from "lucide-react";
import type { CSSProperties, MutableRefObject } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ControlButton } from "@/components/control-button";
import { WarMapNodeCard } from "@/components/warmap-node-card";
import { normalizeNodeSize } from "@/lib/node-size";
import { editableWarMapViewIds, type WarMapEdge, type WarMapNode, type WarMapView, type WarMapViewId } from "@/lib/types";
import { useWarRoomStore } from "@/lib/store";

const nodeTypes = { warmap: WarMapNodeCard };
const edgeTypes = { warmapFreehand: WarMapFreehandEdge };
const NODE_BASE_WIDTH = 210;
const NODE_CARD_HEIGHT = 138;
const FREEHAND_GRID_GAP = 96;
const FREEHAND_NODE_SNAP_RADIUS = 64;
const NODE_SNAP_GRID_GAP = 18;
const NODE_ALIGNMENT_SNAP_RADIUS = 12;
const AUTO_BRIDGE_EDGE_DISTANCE = 56;
const PASTE_OFFSET = 48;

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

type NodeBounds = {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
  center: { x: number; y: number };
};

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
  stroke: "#22d3ee",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
};

function getNodeBounds(node: Pick<WarMapNode, "position" | "size">): NodeBounds {
  const size = normalizeNodeSize(node.size);
  const width = Math.round(NODE_BASE_WIDTH * size.width);
  const height = Math.round(NODE_CARD_HEIGHT * size.height);
  return {
    left: node.position.x,
    right: node.position.x + width,
    top: node.position.y,
    bottom: node.position.y + height,
    width,
    height,
    center: {
      x: node.position.x + width / 2,
      y: node.position.y + height / 2,
    },
  };
}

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

  return <BaseEdge path={path} style={style} markerEnd={markerEnd} interactionWidth={18} />;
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
        stroke="#22d3ee"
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
        stroke="rgba(34, 211, 238, 0.2)"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={12}
      />
      <path
        d={path}
        fill="none"
        stroke="#67e8f9"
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
  const selectNode = useWarRoomStore((state) => state.selectNode);
  const setActiveWarMapView = useWarRoomStore((state) => state.setActiveWarMapView);
  const setNodePosition = useWarRoomStore((state) => state.setNodePosition);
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
  const [isSnapEnabled, setIsSnapEnabled] = useState(true);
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
  const visibleNodeIds = useMemo(
    () => new Set(visibleWarmapNodes.map((node) => node.id)),
    [visibleWarmapNodes],
  );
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
        const linkedCount = new Set([...node.linkedNoteIds, ...node.linkedTaskIds, ...node.linkedDecisionIds]).size;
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
            linkedCount: linkedCount + notes.filter((note) => note.linkedNodeIds.includes(node.id)).length + decisions.filter((decision) => decision.linkedNodeId === node.id).length,
            progress: nodeTasks.length ? Math.round((done / nodeTasks.length) * 100) : 0,
            selected: selectedNodeId === node.id || rippleSelectedIds.includes(node.id)
          }
        };
      }),
    [decisions, notes, rippleSelectedIds, selectedNodeId, tasks, visibleWarmapNodes]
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
            data: { waypoints: edge.waypoints },
            style: warmapEdgeStyle,
          };
        })
        .filter((edge) => visibleNodeIds.has(edge.source) && visibleNodeIds.has(edge.target)),
    [activeWarMapViewId, nodeById, visibleNodeIds, warmapEdges]
  );

  const [nodes, setNodes, onNodesChange] = useNodesState(flowNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(flowEdges);

  useEffect(() => setNodes(flowNodes), [flowNodes, setNodes]);
  useEffect(() => setEdges(flowEdges), [flowEdges, setEdges]);

  const displayEdges = useMemo(
    () =>
      edges.map((edge) =>
        edge.selected
          ? { ...edge, style: { ...warmapEdgeStyle, stroke: "#f0abfc", strokeWidth: 2.5 } }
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
    setIsSnapEnabled((enabled) => !enabled);
    setSnapGuides([]);
  }, []);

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
    const timer = window.setTimeout(() => flowRef.current?.fitView({ padding: 0.2, duration: 180 }), 80);
    return () => window.clearTimeout(timer);
  }, [activeWarMapViewId, layout.fullscreenPanelId, layout.hiddenPanelIds, layout.panels.activity.size, layout.panels.notebook.size, layout.panels.planning.size, layout.panels.nodeDetail.size]);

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
    [activeWarMapViewId, addStoreEdge, canConnectNodes, nodeById]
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

      // Auto-bridge: if a currently unconnected node is dropped between two connected nodes,
      // link it to both ends of the nearest edge segment.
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

      const activeEdges = warmapEdges.filter(
        (edge) =>
          edge.viewId === activeWarMapViewId &&
          edge.source !== node.id &&
          edge.target !== node.id,
      );

      let nearest:
        | { sourceId: string; targetId: string; distance: number }
        | undefined;

      for (const edge of activeEdges) {
        const sourceNode = nodeById.get(edge.source);
        const targetNode = nodeById.get(edge.target);
        if (!sourceNode || !targetNode) continue;

        const sourceCenter = getNodeBounds(sourceNode).center;
        const targetCenter = getNodeBounds(targetNode).center;
        const distance = pointToSegmentDistance(droppedCenter, sourceCenter, targetCenter);

        if (distance <= AUTO_BRIDGE_EDGE_DISTANCE && (!nearest || distance < nearest.distance)) {
          nearest = {
            sourceId: edge.source,
            targetId: edge.target,
            distance,
          };
        }
      }

      if (!nearest) return;

      const hasSourceToNode = warmapEdges.some(
        (edge) =>
          edge.viewId === activeWarMapViewId &&
          edge.source === nearest.sourceId &&
          edge.target === node.id,
      );
      const hasNodeToTarget = warmapEdges.some(
        (edge) =>
          edge.viewId === activeWarMapViewId &&
          edge.source === node.id &&
          edge.target === nearest.targetId,
      );

      if (!hasSourceToNode) addStoreEdge(nearest.sourceId, node.id);
      if (!hasNodeToTarget) addStoreEdge(node.id, nearest.targetId);
    },
    [activeWarMapViewId, addStoreEdge, getSnappedNodePosition, nodeById, setNodePosition, warmapEdges],
  );

  const ripplePath = useMemo(
    () => ripplePoints.map((point) => `${Math.round(point.x)},${Math.round(point.y)}`).join(" "),
    [ripplePoints],
  );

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
      <div className="absolute left-4 top-3 z-10 flex max-w-[calc(100%-220px)] items-center gap-2 rounded border border-slate-800 bg-board-900/90 px-3 py-2 backdrop-blur">
        <div className="min-w-[160px]">
          <div className="text-[11px] uppercase text-slate-500">WarMap Canvas</div>
          <div className="truncate text-sm font-semibold text-slate-100">{breadcrumb}</div>
        </div>
        <div className="mx-1 h-7 w-px bg-slate-800" />
        <ViewSwitcher
          activeViewId={activeWarMapViewId}
          views={warMapViews}
          onSelect={(viewId) => setActiveWarMapView(viewId)}
        />
        <div className="mx-1 h-7 w-px bg-slate-800" />
        <div className="hidden text-[11px] text-slate-500 xl:block">{project.stage} / {project.progress}% progress</div>
        <div className="hidden text-[11px] text-slate-500 2xl:block">{isEditableView ? "Right-click drag selects nodes / Ctrl+C copies" : "This map tab is reserved for a future build"}</div>
      </div>
      {isEditableView && (
        <div className="absolute right-4 top-16 z-10 flex items-center gap-2 text-[11px] text-slate-500">
          <span>Visible nodes: {visibleWarmapNodes.length}</span>
        </div>
      )}
      <div className="absolute right-4 top-3 z-10 flex gap-2">
        {isEditableView && (
          <>
            <ControlButton variant="ghost" onClick={undo} disabled={undoStack.length === 0} title="Undo (Ctrl+Z)" className="disabled:opacity-40 disabled:cursor-not-allowed">
              <Undo2 size={14} />
            </ControlButton>
            <ControlButton variant="ghost" onClick={redo} disabled={redoStack.length === 0} title="Redo (Ctrl+Y)" className="disabled:opacity-40 disabled:cursor-not-allowed">
              <Redo2 size={14} />
            </ControlButton>
            <ControlButton onClick={addNodeAtViewportCenter} title="Add node to Overview">
              <Plus size={14} /> Node
            </ControlButton>
            <ControlButton variant="ghost" onClick={fitWarMapView} title="Fit Overview into view">
              <Scan size={14} /> Fit
            </ControlButton>
            <ControlButton
              variant={isSnapEnabled ? "default" : "ghost"}
              onClick={toggleSnapMode}
              aria-pressed={isSnapEnabled}
              title={isSnapEnabled ? "Turn snap mode off" : "Turn snap mode on"}
            >
              <Magnet size={14} /> Snap
            </ControlButton>
          </>
        )}
        <ControlButton variant="ghost" onClick={() => setFullscreenPanel("warmap")} title="Fullscreen WarMap">
          <Maximize2 size={14} />
        </ControlButton>
        <ControlButton variant="ghost" onClick={() => hidePanel("warmap")} title="Hide WarMap panel">
          <X size={14} />
        </ControlButton>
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
          onInit={(instance) => { flowRef.current = instance; }}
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
          fitView
          fitViewOptions={{ padding: 0.2 }}
        >
          <Background variant={BackgroundVariant.Dots} gap={18} size={0.65} color="rgba(148,163,184,0.24)" />
          <MiniMap pannable zoomable nodeStrokeWidth={2} maskColor="rgba(5,7,13,0.72)" nodeColor="#101827" />
          <Controls />
        </ReactFlow>
      ) : (
        <div className="flex h-full min-h-0 items-center justify-center bg-board-950 px-6 text-center">
          <div className="rounded border border-dashed border-slate-700 bg-board-900/70 px-8 py-7">
            <Construction className="mx-auto mb-3 text-amber-200" size={32} />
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
                className="absolute top-0 h-full w-px bg-cyan-300/65 shadow-[0_0_12px_rgba(103,232,249,0.5)]"
                style={{ left: guide.value }}
              />
            ) : (
              <div
                key={`${guide.axis}-${guide.value}`}
                className="absolute left-0 h-px w-full bg-cyan-300/65 shadow-[0_0_12px_rgba(103,232,249,0.5)]"
                style={{ top: guide.value }}
              />
            ),
          )}
        </div>
      )}
      {isRippling && ripplePoints.length > 1 && (
        <svg className="pointer-events-none absolute inset-0 z-20 h-full w-full" aria-hidden="true">
          <polyline points={ripplePath} fill="none" stroke="rgba(34, 211, 238, 0.18)" strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
          <polyline points={ripplePath} fill="none" stroke="rgba(56, 189, 248, 0.95)" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="14 10" />
          <polyline points={ripplePath} fill="none" stroke="rgba(255, 255, 255, 0.28)" strokeWidth={1} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="3 12" />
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
              ? "h-7 rounded border border-cyan-400/35 bg-cyan-400/10 px-2 text-[11px] font-medium text-cyan-100"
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

function pointToSegmentDistance(point: { x: number; y: number }, start: { x: number; y: number }, end: { x: number; y: number }) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  if (dx === 0 && dy === 0) return Math.hypot(point.x - start.x, point.y - start.y);
  const t = Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / (dx * dx + dy * dy)));
  const projection = { x: start.x + t * dx, y: start.y + t * dy };
  return Math.hypot(point.x - projection.x, point.y - projection.y);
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
