import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const globalsCss = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");

test("global responsive guards do not clip React Flow edge SVGs", () => {
  assert.doesNotMatch(globalsCss, /(?:^|,)\s*svg\s*(?:,|\{)/m);
  assert.match(
    globalsCss,
    /\.react-flow \.react-flow__edges svg,\s*svg\.react-flow__connectionline\s*\{\s*max-width:\s*none;/m,
  );
});
