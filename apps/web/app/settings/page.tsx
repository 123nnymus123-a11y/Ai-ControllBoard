"use client";

import Link from "next/link";
import { Check, Palette } from "lucide-react";
import { useEffect, useState } from "react";
import {
  commandCatalog,
  itemsForGroup,
  shortcutCatalog,
  shortcutGroups,
} from "@/lib/shortcut-catalog";
import { type UITheme, type WarmapDepthPattern } from "@/lib/types";
import { useWarRoomStore } from "@/lib/store";

const SETTINGS_TABS = ["Explorer", "Themes", "Account", "Preferences"] as const;
type SettingsTab = (typeof SETTINGS_TABS)[number];

const SHORTCUT_TABS = ["shortcuts", "commands"] as const;
type ShortcutTab = (typeof SHORTCUT_TABS)[number];

type ThemeCard = {
  id: UITheme;
  name: string;
  description: string;
  swatches: string[];
  label: string;
};

const THEME_CARDS: ThemeCard[] = [
  {
    id: "dark",
    name: "Dark",
    label: "Default",
    description: "The default deep-navy workspace built for long coding sessions.",
    swatches: ["#05070d", "#080c14", "#35d5ff", "#4ade80", "#fbbf24"],
  },
  {
    id: "light",
    name: "Light",
    label: "Light",
    description: "Clean white background for bright environments and shared screens.",
    swatches: ["#fcfdfe", "#f4f6fa", "#0369a1", "#166534", "#92400e"],
  },
  {
    id: "professional",
    name: "Professional",
    label: "Excel style",
    description:
      "Excel-inspired grid aesthetic with crisp whites, structured borders, and Office-blue accents.",
    swatches: ["#ffffff", "#f9f9f9", "#005a9e", "#1b5e37", "#804600"],
  },
  {
    id: "bloomberg",
    name: "Bloomberg Terminal",
    label: "Finance / terminal",
    description:
      "High-contrast terminal finance aesthetic: pure black canvas, amber-orange text, monospace font.",
    swatches: ["#000000", "#0f0f0f", "#ffb000", "#24d66b", "#ff6666"],
  },
];

const WARMAP_DEPTH_OPTIONS: Array<{
  id: WarmapDepthPattern;
  name: string;
  description: string;
}> = [
  {
    id: "dots",
    name: "Dotted depth",
    description: "Layered math-book dots with subtle large and small spacing.",
  },
  {
    id: "lines",
    name: "Line depth",
    description: "Fine and major line layers for cleaner axis-like reading.",
  },
  {
    id: "grid",
    name: "Grid depth",
    description: "Cross guides plus micro-dots for maximum spatial contrast.",
  },
];

function UnderConstruction({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
      <div className="text-4xl">🚧</div>
      <div>
        <p className="text-lg font-medium text-slate-100">{label}</p>
        <p className="mt-1 text-sm text-slate-500">This feature is coming soon.</p>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<SettingsTab>("Explorer");
  const [shortcutTab, setShortcutTab] = useState<ShortcutTab>("shortcuts");
  const [mounted, setMounted] = useState(false);
  const uiTheme = useWarRoomStore((state) => state.uiTheme);
  const setUITheme = useWarRoomStore((state) => state.setUITheme);
  const warmapDepthPattern = useWarRoomStore((state) => state.warmapDepthPattern);
  const setWarmapDepthPattern = useWarRoomStore((state) => state.setWarmapDepthPattern);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <main className="min-h-screen bg-board-950 px-5 py-8 text-slate-100 sm:px-8">
      <div className="mx-auto w-full max-w-5xl rounded-xl border border-slate-800 bg-board-900/75 p-5 shadow-2xl sm:p-7">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wide text-slate-500">Configuration</p>
            <h1 className="text-2xl font-semibold text-slate-100">Settings</h1>
            <p className="mt-2 text-sm text-slate-400">
              Manage shortcuts, themes, and workspace preferences.
            </p>
          </div>
          <Link
            href="/"
            className="rounded border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:border-slate-500 hover:text-slate-100"
          >
            Back to board
          </Link>
        </div>

        {/* Top-level tabs */}
        <div className="mb-6 flex gap-1 border-b border-slate-800 pb-3">
          {SETTINGS_TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={
                activeTab === tab
                  ? "h-9 rounded border border-accent-400/45 bg-accent-400/10 px-3 text-xs text-accent-100"
                  : "h-9 rounded border border-slate-800 bg-board-950/70 px-3 text-xs text-slate-400 hover:border-slate-600 hover:text-slate-100"
              }
            >
              {tab}
            </button>
          ))}
        </div>

        {/* ── Explorer tab ── */}
        {activeTab === "Explorer" && (
          <div>
            <div className="mb-4 flex gap-1">
              {SHORTCUT_TABS.map((tab) => (
                <button
                  key={tab}
                  onClick={() => setShortcutTab(tab)}
                  className={
                    shortcutTab === tab
                      ? "h-9 rounded border border-accent-400/45 bg-accent-400/10 px-3 text-xs capitalize text-accent-100"
                      : "h-9 rounded border border-slate-800 bg-board-950/70 px-3 text-xs capitalize text-slate-400 hover:border-slate-600 hover:text-slate-100"
                  }
                >
                  {tab}
                </button>
              ))}
            </div>

            {shortcutTab === "shortcuts" ? (
              <div className="space-y-4">
                {shortcutGroups.map((group) => {
                  const shortcuts = itemsForGroup(shortcutCatalog, group);
                  if (!shortcuts.length) return null;
                  return (
                    <section
                      key={group}
                      className="overflow-hidden rounded-lg border border-slate-800"
                    >
                      <div className="border-b border-slate-800 bg-board-950/70 px-4 py-3 text-xs font-medium uppercase text-slate-500">
                        {group}
                      </div>
                      <div className="divide-y divide-slate-800">
                        {shortcuts.map((shortcut) => (
                          <div
                            key={`${shortcut.group}-${shortcut.keys}-${shortcut.action}`}
                            className="grid grid-cols-[150px_170px_1fr] gap-3 px-4 py-3 text-sm text-slate-200 max-sm:grid-cols-1"
                          >
                            <kbd className="w-fit rounded border border-slate-700 bg-board-950 px-2 py-1 text-xs text-slate-100">
                              {shortcut.keys}
                            </kbd>
                            <span className="text-slate-400">{shortcut.where}</span>
                            <span>{shortcut.action}</span>
                          </div>
                        ))}
                      </div>
                    </section>
                  );
                })}
              </div>
            ) : (
              <div className="grid gap-4 lg:grid-cols-2">
                {shortcutGroups.map((group) => {
                  const commands = itemsForGroup(commandCatalog, group);
                  if (!commands.length) return null;
                  return (
                    <section
                      key={group}
                      className="overflow-hidden rounded-lg border border-slate-800"
                    >
                      <div className="border-b border-slate-800 bg-board-950/70 px-4 py-3 text-xs font-medium uppercase text-slate-500">
                        {group}
                      </div>
                      <div className="divide-y divide-slate-800">
                        {commands.map((command) => (
                          <div key={command.id} className="px-4 py-3">
                            <div className="text-sm font-medium text-slate-100">
                              {command.label}
                            </div>
                            <div className="mt-1 text-xs text-slate-500">
                              {command.description}
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── Themes tab ── */}
        {activeTab === "Themes" && (
          <div>
            <div className="mb-5 flex items-center gap-2 text-slate-400">
              <Palette size={15} />
              <p className="text-sm">
                Select a UI profile. Changes apply instantly and persist across sessions.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {THEME_CARDS.map((card) => {
                const isActive = mounted && uiTheme === card.id;
                return (
                  <div
                    key={card.id}
                    className={`relative flex flex-col gap-3 rounded-xl border p-5 transition-all ${
                      isActive
                        ? "border-accent-400/60 bg-accent-400/5 shadow-[0_0_0_1px_rgb(var(--accent)_/_0.25)]"
                        : "border-slate-800 bg-board-850/60 hover:border-slate-600"
                    }`}
                  >
                    {/* Active check */}
                    {isActive && (
                      <span className="absolute right-4 top-4 flex h-5 w-5 items-center justify-center rounded-full bg-accent-400/20 text-accent-300">
                        <Check size={11} strokeWidth={3} />
                      </span>
                    )}

                    {/* Color swatches */}
                    <div className="flex gap-1.5">
                      {card.swatches.map((color) => (
                        <div
                          key={color}
                          className="h-6 w-6 rounded border border-slate-700/40"
                          style={{ background: color }}
                        />
                      ))}
                    </div>

                    {/* Name + label */}
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-100">
                          {card.name}
                        </span>
                        <span className="rounded bg-board-700 px-1.5 py-0.5 text-[10px] text-slate-400">
                          {card.label}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        {card.description}
                      </p>
                    </div>

                    {/* Select button */}
                    <button
                      onClick={() => setUITheme(card.id)}
                      disabled={isActive}
                      className={`mt-auto h-8 rounded border text-xs font-medium transition-colors ${
                        isActive
                          ? "cursor-default border-accent-400/45 bg-accent-400/10 text-accent-300"
                          : "border-slate-700 text-slate-300 hover:border-slate-500 hover:text-slate-100"
                      }`}
                    >
                      {isActive ? "Active" : "Select"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── Account tab ── */}
        {activeTab === "Account" && <UnderConstruction label="Account" />}

        {/* ── Preferences tab ── */}
        {activeTab === "Preferences" && (
          <div className="space-y-6">
            <section className="rounded-xl border border-slate-800 bg-board-850/50 p-5">
              <div className="mb-4">
                <h2 className="text-sm font-semibold text-slate-100">WarMap depth pattern</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Tune canvas contrast with layered dots or lines. This setting is saved locally.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {WARMAP_DEPTH_OPTIONS.map((option) => {
                  const isActive = warmapDepthPattern === option.id;
                  return (
                    <button
                      key={option.id}
                      onClick={() => setWarmapDepthPattern(option.id)}
                      className={
                        isActive
                          ? "rounded-lg border border-accent-400/60 bg-accent-400/10 p-3 text-left"
                          : "rounded-lg border border-slate-800 bg-board-900/70 p-3 text-left hover:border-slate-600"
                      }
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-slate-100">{option.name}</span>
                        {isActive && (
                          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-accent-400/20 text-accent-300">
                            <Check size={11} strokeWidth={3} />
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-500">{option.description}</p>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
