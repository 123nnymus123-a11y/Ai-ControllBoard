"use client";

import Link from "next/link";
import { useState } from "react";

const shortcuts = [
  {
    keys: "Backspace",
    where: "WarMap canvas",
    action: "Delete selected WarMap node"
  },
  {
    keys: "Ctrl/Cmd + K",
    where: "Workspace",
    action: "Toggle command palette"
  },
  {
    keys: "Esc",
    where: "Command palette",
    action: "Close command palette"
  }
];

const commands = [
  { label: "Add note", description: "Create a blank note in the active notebook category" },
  { label: "Add task", description: "Create a backlog task" },
  { label: "Add WarMap node", description: "Place a new node on the Overview canvas" },
  { label: "Open Notebook focus", description: "Expand notebook into a full workspace" },
  { label: "Open Planning focus", description: "Expand planning control into workstream mode" },
  { label: "Show all panels", description: "Bring every hidden workspace panel back" },
];

export default function ShortcutsPage() {
  const [activeTab, setActiveTab] = useState<"shortcuts" | "commands">("shortcuts");

  return (
    <main className="min-h-screen bg-board-950 px-5 py-8 text-slate-100 sm:px-8">
      <div className="mx-auto w-full max-w-3xl rounded-xl border border-slate-800 bg-board-900/75 p-5 shadow-2xl sm:p-7">
        <div className="mb-6 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wide text-slate-500">Documentation</p>
            <h1 className="text-2xl font-semibold text-slate-100">Shortcuts</h1>
            <p className="mt-2 text-sm text-slate-400">Use shortcuts and commands to move faster in Dev WarRoom.</p>
          </div>
          <Link href="/" className="rounded border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:border-slate-500 hover:text-white">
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
                  ? "h-9 rounded border border-cyan-400/35 bg-cyan-400/10 px-3 text-xs capitalize text-cyan-100"
                  : "h-9 rounded border border-slate-800 bg-board-950/70 px-3 text-xs capitalize text-slate-400 hover:border-slate-600 hover:text-slate-100"
              }
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab === "shortcuts" ? (
          <div className="overflow-hidden rounded-lg border border-slate-800">
            <table className="w-full border-collapse text-left">
              <thead className="bg-board-950/70 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Shortcut</th>
                  <th className="px-4 py-3 font-medium">Where</th>
                  <th className="px-4 py-3 font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {shortcuts.map((shortcut) => (
                  <tr key={shortcut.keys} className="border-t border-slate-800 text-sm text-slate-200">
                    <td className="px-4 py-3">
                      <kbd className="rounded border border-slate-700 bg-board-950 px-2 py-1 text-xs text-slate-100">{shortcut.keys}</kbd>
                    </td>
                    <td className="px-4 py-3 text-slate-400">{shortcut.where}</td>
                    <td className="px-4 py-3">{shortcut.action}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-hidden rounded-lg border border-slate-800">
            {commands.map((command) => (
              <div key={command.label} className="border-t border-slate-800 px-4 py-3 first:border-t-0">
                <div className="text-sm font-medium text-slate-100">{command.label}</div>
                <div className="mt-1 text-xs text-slate-500">{command.description}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
