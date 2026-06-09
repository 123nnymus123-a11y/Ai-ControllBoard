import assert from "node:assert/strict";
import test from "node:test";
import {
  collectAutoBridgeCandidates,
  collectTouchingParentAssignments,
} from "./warmap-geometry";
import type { WarMapEdge, WarMapNode } from "./types";

function node(id: string, x: number, y: number): WarMapNode {
  return {
    id,
    viewId: "overview",
    title: id,
    description: id,
    category: "Test",
    status: "Active",
    shape: "rounded",
    size: { width: 1, height: 1 },
    color: "#000000",
    icon: "Circle",
    position: { x, y },
    linkedNoteIds: [],
    linkedTaskIds: [],
    linkedDecisionIds: [],
    comments: "",
    createdAt: "2026-06-09T00:00:00.000Z",
    updatedAt: "2026-06-09T00:00:00.000Z",
  };
}

test("collectTouchingParentAssignments groups a chain through nearby neighbors", () => {
  const nodes = [node("a", 0, 0), node("b", 222, 0), node("c", 444, 0)];

  const assignments = collectTouchingParentAssignments(nodes);

  assert.equal(assignments.get("a"), undefined);
  assert.equal(assignments.get("b"), "a");
  assert.equal(assignments.get("c"), "a");
});

test("collectAutoBridgeCandidates returns every nearby edge segment", () => {
  const sourceOne = node("source-1", -105, 0);
  const targetOne = node("target-1", -105, 200);
  const sourceTwo = node("source-2", -85, 0);
  const targetTwo = node("target-2", -85, 200);
  const edges: WarMapEdge[] = [
    { id: "edge-1", viewId: "overview", source: sourceOne.id, target: targetOne.id },
    { id: "edge-2", viewId: "overview", source: sourceTwo.id, target: targetTwo.id },
  ];
  const nodesById = new Map(nodesToMap([sourceOne, targetOne, sourceTwo, targetTwo]));

  const candidates = collectAutoBridgeCandidates({
    droppedNodeId: "inserted",
    droppedCenter: { x: 10, y: 100 },
    activeViewId: "overview",
    edges,
    nodesById,
    maxDistance: 30,
  });

  assert.equal(candidates.length, 2);
  assert.deepEqual(
    candidates.map((candidate) => `${candidate.sourceId}->${candidate.targetId}`),
    ["source-1->target-1", "source-2->target-2"],
  );
});

function nodesToMap(items: WarMapNode[]) {
  return items.map((item) => [item.id, item] as const);
}