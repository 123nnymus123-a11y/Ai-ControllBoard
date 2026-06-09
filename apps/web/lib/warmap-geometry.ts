import { normalizeNodeSize } from "./node-size";
import type { WarMapEdge, WarMapNode } from "./types";

export const NODE_BASE_WIDTH = 210;
export const NODE_CARD_HEIGHT = 138;
export const NODE_ALIGNMENT_SNAP_RADIUS = 12;
export const AUTO_BRIDGE_EDGE_DISTANCE = 56;
export const NODE_GROUPING_GAP_TOLERANCE = 18;

export type NodeBounds = {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
  center: { x: number; y: number };
};

export type AutoBridgeCandidate = {
  sourceId: string;
  targetId: string;
  distance: number;
};

function compareTouchingMotherCandidate(
  left: { id: string; bounds: NodeBounds },
  right: { id: string; bounds: NodeBounds },
) {
  const leftArea = left.bounds.width * left.bounds.height;
  const rightArea = right.bounds.width * right.bounds.height;
  if (leftArea !== rightArea) return rightArea - leftArea;
  if (left.bounds.top !== right.bounds.top) return left.bounds.top - right.bounds.top;
  if (left.bounds.left !== right.bounds.left) return left.bounds.left - right.bounds.left;
  return left.id.localeCompare(right.id);
}

export function getNodeBounds(node: Pick<WarMapNode, "position" | "size">): NodeBounds {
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

export function boundsTouchOrNear(
  left: NodeBounds,
  right: NodeBounds,
  gapTolerance = NODE_GROUPING_GAP_TOLERANCE,
) {
  return (
    left.left <= right.right + gapTolerance &&
    left.right >= right.left - gapTolerance &&
    left.top <= right.bottom + gapTolerance &&
    left.bottom >= right.top - gapTolerance
  );
}

export function collectTouchingParentAssignments(nodes: WarMapNode[]) {
  const entries = nodes.map((node) => ({ id: node.id, bounds: getNodeBounds(node) }));
  const assignments = new Map<string, string | undefined>(nodes.map((node) => [node.id, undefined]));
  const visited = new Set<string>();

  for (const entry of entries) {
    if (visited.has(entry.id)) continue;

    const component: Array<{ id: string; bounds: NodeBounds }> = [];
    const queue = [entry];
    visited.add(entry.id);

    while (queue.length > 0) {
      const current = queue.shift();
      if (!current) continue;
      component.push(current);

      for (const candidate of entries) {
        if (visited.has(candidate.id) || candidate.id === current.id) continue;
        if (!boundsTouchOrNear(current.bounds, candidate.bounds)) continue;
        visited.add(candidate.id);
        queue.push(candidate);
      }
    }

    if (component.length < 2) continue;

    const mother = component.reduce((best, candidate) =>
      compareTouchingMotherCandidate(best, candidate) <= 0 ? best : candidate,
    );

    for (const node of component) {
      assignments.set(node.id, node.id === mother.id ? undefined : mother.id);
    }
  }

  return assignments;
}

export function pointToSegmentDistance(
  point: { x: number; y: number },
  start: { x: number; y: number },
  end: { x: number; y: number },
) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  if (dx === 0 && dy === 0) return Math.hypot(point.x - start.x, point.y - start.y);
  const t = Math.max(
    0,
    Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / (dx * dx + dy * dy)),
  );
  const projection = { x: start.x + t * dx, y: start.y + t * dy };
  return Math.hypot(point.x - projection.x, point.y - projection.y);
}

export function collectAutoBridgeCandidates(input: {
  droppedNodeId: string;
  droppedCenter: { x: number; y: number };
  activeViewId: string;
  edges: WarMapEdge[];
  nodesById: Map<string, WarMapNode>;
  maxDistance?: number;
}) {
  const maxDistance = input.maxDistance ?? AUTO_BRIDGE_EDGE_DISTANCE;
  const candidates = input.edges
    .filter(
      (edge) =>
        edge.viewId === input.activeViewId &&
        edge.source !== input.droppedNodeId &&
        edge.target !== input.droppedNodeId,
    )
    .map((edge) => {
      const sourceNode = input.nodesById.get(edge.source);
      const targetNode = input.nodesById.get(edge.target);
      if (!sourceNode || !targetNode) return undefined;

      const sourceCenter = getNodeBounds(sourceNode).center;
      const targetCenter = getNodeBounds(targetNode).center;
      const distance = pointToSegmentDistance(input.droppedCenter, sourceCenter, targetCenter);
      if (distance > maxDistance) return undefined;

      return {
        sourceId: edge.source,
        targetId: edge.target,
        distance,
      } satisfies AutoBridgeCandidate;
    })
    .filter((candidate): candidate is AutoBridgeCandidate => Boolean(candidate))
    .sort((left, right) => left.distance - right.distance);

  const uniqueCandidates: AutoBridgeCandidate[] = [];
  const seen = new Set<string>();

  for (const candidate of candidates) {
    const key = `${candidate.sourceId}->${candidate.targetId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    uniqueCandidates.push(candidate);
  }

  return uniqueCandidates;
}