import type { NodeSize } from "./types";

export const NODE_SIZE_MIN = 0.8;
export const NODE_SIZE_MAX = 1.8;
export const NODE_SIZE_DEFAULT: NodeSize = { width: 1, height: 1 };

export type LegacyNodeSize = NodeSize | number | null | undefined;

function clampSizeValue(value: number) {
  return Math.max(NODE_SIZE_MIN, Math.min(NODE_SIZE_MAX, value));
}

export function normalizeNodeSize(value: LegacyNodeSize): NodeSize {
  if (typeof value === "number") {
    return {
      width: clampSizeValue(value),
      height: 1,
    };
  }

  if (!value || typeof value !== "object") {
    return { ...NODE_SIZE_DEFAULT };
  }

  return {
    width: clampSizeValue(
      typeof value.width === "number" ? value.width : NODE_SIZE_DEFAULT.width,
    ),
    height: clampSizeValue(
      typeof value.height === "number"
        ? value.height
        : NODE_SIZE_DEFAULT.height,
    ),
  };
}
