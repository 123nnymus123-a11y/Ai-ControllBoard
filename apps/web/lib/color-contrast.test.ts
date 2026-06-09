import assert from "node:assert/strict";
import test from "node:test";
import {
  adjustColorForContrast,
  contrastRatio,
  NODE_SURFACE_BY_THEME,
} from "./color-contrast";

test("darkens a bright node color for light profiles without changing the input", () => {
  const storedColor = "#35d5ff";
  const displayColor = adjustColorForContrast(
    storedColor,
    NODE_SURFACE_BY_THEME.light,
  );

  assert.equal(storedColor, "#35d5ff");
  assert.notEqual(displayColor, storedColor);
  assert.ok(contrastRatio(displayColor, NODE_SURFACE_BY_THEME.light) >= 3);
});

test("lightens a dark node color for dark profiles", () => {
  const displayColor = adjustColorForContrast(
    "#172033",
    NODE_SURFACE_BY_THEME.dark,
  );

  assert.notEqual(displayColor, "#172033");
  assert.ok(contrastRatio(displayColor, NODE_SURFACE_BY_THEME.dark) >= 3);
});

test("preserves a node color that already meets the contrast target", () => {
  assert.equal(
    adjustColorForContrast("#b91c1c", NODE_SURFACE_BY_THEME.light),
    "#b91c1c",
  );
});

test("uses a contrast-safe fallback for invalid node colors", () => {
  const displayColor = adjustColorForContrast(
    "not-a-color",
    NODE_SURFACE_BY_THEME.professional,
  );

  assert.match(displayColor, /^#[0-9a-f]{6}$/);
  assert.ok(contrastRatio(displayColor, NODE_SURFACE_BY_THEME.professional) >= 3);
});

