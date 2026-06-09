"use client";

import Link from "next/link";
import { useState } from "react";
import { commandCatalog, itemsForGroup, shortcutCatalog, shortcutGroups } from "@/lib/shortcut-catalog";

export default function ShortcutsPage() {
  const [activeTab, setActiveTab] = useState<"shortcuts" | "commands">("shortcuts");

  return (
    <main className="min-h-screen bg-board-950 px-5 py-8 text-slate-100 sm:px-8">
      <div className="mx-auto w-full max-w-5xl rounded-xl border border-slate-800 bg-board-900/75 p-5 shadow-2xl sm:p-7">
        <div className="mb-6 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wide text-slate-500">Documentation</p>
            <h1 className="text-2xl font-semibold text-slate-100">Shortcuts</h1>
            <p className="mt-2 text-sm text-slate-400">Use shortcuts and commands to move faster in Dev WarRoom.</p>
          </div>
          <Link href="/" className="rounded border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:border-slate-500 hover:text-slate-100">
            Back to board
          </Link>
        </div>

        <div className="mb-4 flex gap-1">
          {(["shortcuts", "commands"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={
                activeTab === tab
                  ? "h-9 rounded border border-accent-400/35 bg-accent-400/10 px-3 text-xs capitalize text-accent-100"
                  : "h-9 rounded border border-slate-800 bg-board-950/70 px-3 text-xs capitalize text-slate-400 hover:border-slate-600 hover:text-slate-100"
              }
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab === "shortcuts" ? (
          <div className="space-y-4">
            {shortcutGroups.map((group) => {
              const shortcuts = itemsForGroup(shortcutCatalog, group);
              if (!shortcuts.length) return null;
              return (
                <section key={group} className="overflow-hidden rounded-lg border border-slate-800">
                  <div className="border-b border-slate-800 bg-board-950/70 px-4 py-3 text-xs font-medium uppercase text-slate-500">
                    {group}
                  </div>
                  <div className="divide-y divide-slate-800">
                    {shortcuts.map((shortcut) => (
                      <div key={`${shortcut.group}-${shortcut.keys}-${shortcut.action}`} className="grid grid-cols-[150px_170px_1fr] gap-3 px-4 py-3 text-sm text-slate-200 max-sm:grid-cols-1">
                        <kbd className="w-fit rounded border border-slate-700 bg-board-950 px-2 py-1 text-xs text-slate-100">{shortcut.keys}</kbd>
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
                <section key={group} className="overflow-hidden rounded-lg border border-slate-800">
                  <div className="border-b border-slate-800 bg-board-950/70 px-4 py-3 text-xs font-medium uppercase text-slate-500">
                    {group}
                  </div>
                  <div className="divide-y divide-slate-800">
                    {commands.map((command) => (
                      <div key={command.id} className="px-4 py-3">
                        <div className="text-sm font-medium text-slate-100">{command.label}</div>
                        <div className="mt-1 text-xs text-slate-500">{command.description}</div>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
