import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

type Rgb = [number, number, number];

const themeNames = ["dark", "light", "professional", "bloomberg"] as const;
const semanticNames = ["accent", "success", "warning", "danger", "special"] as const;
const webRoot = path.resolve(import.meta.dirname, "..");
const globalsPath = path.join(webRoot, "app", "globals.css");

test("all UI profiles meet WCAG AA token contrast targets", async () => {
  const css = await readFile(globalsPath, "utf8");

  for (const themeName of themeNames) {
    const variables = parseThemeVariables(css, themeName);
    const surfaces = [variables["board-950"], variables["board-900"]];

    for (const textToken of ["slate-100", "slate-200", "slate-300", "slate-400", "slate-500", "slate-600"]) {
      for (const surface of surfaces) {
        assertContrast(themeName, textToken, variables[textToken], surface, 4.5);
      }
    }

    for (const semanticName of semanticNames) {
      for (const surface of surfaces) {
        assertContrast(themeName, semanticName, variables[semanticName], surface, 4.5);
      }

      assertContrast(
        themeName,
        `on-${semanticName}`,
        variables[`on-${semanticName}`],
        variables[semanticName],
        4.5,
      );
    }

    for (const surface of surfaces) {
      assertContrast(themeName, "control-border", variables["control-border"], surface, 3);
      assertContrast(themeName, "focus-ring", variables["focus-ring"], surface, 3);
    }
  }
});

test("theme-sensitive utility colors use semantic tokens", async () => {
  const files = await sourceFiles([
    path.join(webRoot, "app"),
    path.join(webRoot, "components"),
  ]);
  const forbiddenUtility =
    /\b(?:text|bg|border|ring|divide)-(?:cyan|sky|green|emerald|teal|amber|orange|red|violet|fuchsia)-\d+/;

  for (const file of files) {
    const source = await readFile(file, "utf8");
    assert.equal(
      forbiddenUtility.test(source),
      false,
      `${path.relative(webRoot, file)} uses a fixed theme-sensitive utility color`,
    );
  }
});

test("WarMap chrome does not reintroduce fixed dark-profile colors", async () => {
  const source = await readFile(
    path.join(webRoot, "components", "warmap-canvas.tsx"),
    "utf8",
  );
  const forbiddenColors =
    /#(?:22d3ee|67e8f9|f0abfc|101827)|rgba?\(\s*(?:34\s*,\s*211\s*,\s*238|56\s*,\s*189\s*,\s*248|148\s*,\s*163\s*,\s*184|5\s*,\s*7\s*,\s*13)/i;

  assert.equal(forbiddenColors.test(source), false);
});

function parseThemeVariables(css: string, themeName: (typeof themeNames)[number]) {
  const selector = new RegExp(
    `\\[data-theme="${themeName}"\\]\\s*\\{([\\s\\S]*?)\\}`,
  );
  const block = css.match(selector)?.[1];
  assert.ok(block, `Missing ${themeName} theme block`);

  const variables: Record<string, Rgb> = {};
  for (const match of block.matchAll(/--([\w-]+):\s*(\d+)\s+(\d+)\s+(\d+);/g)) {
    variables[match[1]] = [
      Number(match[2]),
      Number(match[3]),
      Number(match[4]),
    ];
  }
  return variables;
}

function assertContrast(
  themeName: string,
  tokenName: string,
  foreground: Rgb,
  background: Rgb,
  minimum: number,
) {
  assert.ok(foreground, `${themeName} is missing --${tokenName}`);
  assert.ok(background, `${themeName} is missing a tested surface token`);
  const ratio = contrastRatio(foreground, background);
  assert.ok(
    ratio >= minimum,
    `${themeName} --${tokenName} contrast ${ratio.toFixed(2)} is below ${minimum}:1`,
  );
}

function contrastRatio(foreground: Rgb, background: Rgb) {
  const foregroundLuminance = luminance(foreground);
  const backgroundLuminance = luminance(background);
  return (
    (Math.max(foregroundLuminance, backgroundLuminance) + 0.05) /
    (Math.min(foregroundLuminance, backgroundLuminance) + 0.05)
  );
}

function luminance(rgb: Rgb) {
  const [red, green, blue] = rgb.map((channel) => {
    const value = channel / 255;
    return value <= 0.04045
      ? value / 12.92
      : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

async function sourceFiles(directories: string[]) {
  const files: string[] = [];

  for (const directory of directories) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const entryPath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        files.push(...(await sourceFiles([entryPath])));
      } else if (entry.name.endsWith(".tsx")) {
        files.push(entryPath);
      }
    }
  }

  return files;
}
