import type { UITheme } from "@/lib/types";

type Rgb = {
  r: number;
  g: number;
  b: number;
};

type Hsl = {
  h: number;
  s: number;
  l: number;
};

export const NODE_SURFACE_BY_THEME: Record<UITheme, string> = {
  dark: "#05070d",
  light: "#fcfdfe",
  professional: "#ffffff",
  bloomberg: "#000000",
};

const DEFAULT_ACCENT = "#35d5ff";

export function contrastRatio(foreground: string, background: string) {
  const foregroundRgb = parseHexColor(foreground);
  const backgroundRgb = parseHexColor(background);
  if (!foregroundRgb || !backgroundRgb) return 1;

  const lighter = Math.max(relativeLuminance(foregroundRgb), relativeLuminance(backgroundRgb));
  const darker = Math.min(relativeLuminance(foregroundRgb), relativeLuminance(backgroundRgb));
  return (lighter + 0.05) / (darker + 0.05);
}

export function adjustColorForContrast(
  color: string,
  background: string,
  minimumRatio = 3,
) {
  const backgroundRgb = parseHexColor(background) ?? { r: 0, g: 0, b: 0 };
  const inputRgb = parseHexColor(color) ?? parseHexColor(DEFAULT_ACCENT)!;
  const normalized = rgbToHex(inputRgb);

  if (contrastRatio(normalized, rgbToHex(backgroundRgb)) >= minimumRatio) {
    return normalized;
  }

  const inputHsl = rgbToHsl(inputRgb);
  const candidates = [
    findNearestLightness(inputHsl, backgroundRgb, minimumRatio, 0),
    findNearestLightness(inputHsl, backgroundRgb, minimumRatio, 1),
  ].filter((candidate): candidate is Hsl => candidate !== undefined);

  if (!candidates.length) return normalized;

  const nearest = candidates.reduce((best, candidate) =>
    Math.abs(candidate.l - inputHsl.l) < Math.abs(best.l - inputHsl.l) ? candidate : best,
  );
  return rgbToHex(hslToRgb(nearest));
}

function findNearestLightness(
  color: Hsl,
  background: Rgb,
  minimumRatio: number,
  endpoint: 0 | 1,
): Hsl | undefined {
  const endpointColor = hslToRgb({ ...color, l: endpoint });
  if (ratioForRgb(endpointColor, background) < minimumRatio) return undefined;

  let passing: number = endpoint;
  let failing: number = color.l;

  for (let iteration = 0; iteration < 24; iteration += 1) {
    const candidate = (passing + failing) / 2;
    const candidateRgb = hslToRgb({ ...color, l: candidate });
    if (ratioForRgb(candidateRgb, background) >= minimumRatio) {
      passing = candidate;
    } else {
      failing = candidate;
    }
  }

  const roundingSafety = endpoint === 0 ? -1 / 1024 : 1 / 1024;
  return {
    ...color,
    l: Math.min(1, Math.max(0, passing + roundingSafety)),
  };
}

function ratioForRgb(foreground: Rgb, background: Rgb) {
  const lighter = Math.max(relativeLuminance(foreground), relativeLuminance(background));
  const darker = Math.min(relativeLuminance(foreground), relativeLuminance(background));
  return (lighter + 0.05) / (darker + 0.05);
}

function parseHexColor(value: string): Rgb | undefined {
  const normalized = value.trim().replace(/^#/, "");
  const expanded =
    normalized.length === 3
      ? normalized
          .split("")
          .map((character) => character.repeat(2))
          .join("")
      : normalized;

  if (!/^[0-9a-f]{6}$/i.test(expanded)) return undefined;
  return {
    r: Number.parseInt(expanded.slice(0, 2), 16),
    g: Number.parseInt(expanded.slice(2, 4), 16),
    b: Number.parseInt(expanded.slice(4, 6), 16),
  };
}

function relativeLuminance({ r, g, b }: Rgb) {
  const [red, green, blue] = [r, g, b].map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function rgbToHex({ r, g, b }: Rgb) {
  return `#${[r, g, b]
    .map((channel) => Math.round(channel).toString(16).padStart(2, "0"))
    .join("")}`;
}

function rgbToHsl({ r, g, b }: Rgb): Hsl {
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const maximum = Math.max(red, green, blue);
  const minimum = Math.min(red, green, blue);
  const delta = maximum - minimum;
  const lightness = (maximum + minimum) / 2;

  if (delta === 0) return { h: 0, s: 0, l: lightness };

  const saturation = delta / (1 - Math.abs(2 * lightness - 1));
  let hue =
    maximum === red
      ? ((green - blue) / delta) % 6
      : maximum === green
        ? (blue - red) / delta + 2
        : (red - green) / delta + 4;
  hue *= 60;
  if (hue < 0) hue += 360;

  return { h: hue, s: saturation, l: lightness };
}

function hslToRgb({ h, s, l }: Hsl): Rgb {
  const chroma = (1 - Math.abs(2 * l - 1)) * s;
  const hue = h / 60;
  const intermediate = chroma * (1 - Math.abs((hue % 2) - 1));
  const [red, green, blue] =
    hue < 1
      ? [chroma, intermediate, 0]
      : hue < 2
        ? [intermediate, chroma, 0]
        : hue < 3
          ? [0, chroma, intermediate]
          : hue < 4
            ? [0, intermediate, chroma]
            : hue < 5
              ? [intermediate, 0, chroma]
              : [chroma, 0, intermediate];
  const match = l - chroma / 2;

  return {
    r: (red + match) * 255,
    g: (green + match) * 255,
    b: (blue + match) * 255,
  };
}
