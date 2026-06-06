export type ShortcutGroup =
  | "Workspace"
  | "Navigation"
  | "Panels"
  | "WarMap"
  | "Notebook"
  | "Planning";

export type ShortcutItem = {
  group: ShortcutGroup;
  keys: string;
  where: string;
  action: string;
};

export type CommandId =
  | "add-note"
  | "add-task"
  | "add-decision"
  | "add-warmap-node"
  | "fit-warmap"
  | "toggle-snap"
  | "open-notebook-focus"
  | "open-planning-focus"
  | "open-warmap-fullscreen"
  | "open-timeline-fullscreen"
  | "show-all-panels"
  | "reset-layout"
  | "open-shortcuts-docs"
  | "export-json";

export type CommandItem = {
  id: CommandId;
  group: ShortcutGroup;
  label: string;
  description: string;
};

export const shortcutGroups: ShortcutGroup[] = [
  "Workspace",
  "Navigation",
  "Panels",
  "WarMap",
  "Notebook",
  "Planning",
];

export const shortcutCatalog: ShortcutItem[] = [
  { group: "Workspace", keys: "Ctrl/Cmd + K", where: "Workspace", action: "Open commands" },
  { group: "Workspace", keys: "Ctrl/Cmd + /", where: "Workspace", action: "Open shortcuts help" },
  { group: "Workspace", keys: "Esc", where: "Open overlay", action: "Close help or command surface" },
  { group: "Navigation", keys: "Top navigation", where: "Workspace", action: "Open Board, Tasks, Decisions, or Shortcuts" },
  { group: "Panels", keys: "Panels menu", where: "Workspace toolbar", action: "Show or hide workspace panels" },
  { group: "Panels", keys: "Reset layout", where: "Workspace toolbar", action: "Restore the default panel layout" },
  { group: "Panels", keys: "Fullscreen button", where: "Panel header", action: "Open a panel in focused fullscreen mode" },
  { group: "WarMap", keys: "N", where: "Active WarMap canvas", action: "Add a WarMap node at the viewport center" },
  { group: "WarMap", keys: "F", where: "Active WarMap canvas", action: "Fit the WarMap view" },
  { group: "WarMap", keys: "S", where: "Active WarMap canvas", action: "Toggle snap mode" },
  { group: "WarMap", keys: "Delete / Backspace", where: "Active WarMap canvas", action: "Delete selected node or connection" },
  { group: "WarMap", keys: "Right-click drag", where: "WarMap Overview", action: "Lasso-select nodes" },
  { group: "WarMap", keys: "Ctrl/Cmd + click", where: "WarMap node", action: "Add or remove a node from selection" },
  { group: "WarMap", keys: "Ctrl/Cmd + C", where: "WarMap Overview", action: "Copy selected nodes" },
  { group: "WarMap", keys: "Ctrl/Cmd + V", where: "WarMap Overview", action: "Paste copied nodes" },
  { group: "WarMap", keys: "Ctrl/Cmd + Z", where: "WarMap Overview", action: "Undo map change" },
  { group: "WarMap", keys: "Ctrl/Cmd + Y", where: "WarMap Overview", action: "Redo map change" },
  { group: "WarMap", keys: "Ctrl/Cmd + Shift + Z", where: "WarMap Overview", action: "Redo map change" },
  { group: "WarMap", keys: "Ctrl/Cmd while connecting", where: "WarMap node handle", action: "Draw a freehand connection" },
  { group: "Notebook", keys: "Notebook focus command", where: "Commands", action: "Open the notebook as a full workspace" },
  { group: "Notebook", keys: "New note command", where: "Commands", action: "Create a note in the active category" },
  { group: "Planning", keys: "Planning focus command", where: "Commands", action: "Open planning control in workstream mode" },
  { group: "Planning", keys: "New task command", where: "Commands", action: "Create a backlog task" },
];

export const commandCatalog: CommandItem[] = [
  { id: "add-note", group: "Notebook", label: "Add note", description: "Create a blank note in the active notebook category" },
  { id: "add-task", group: "Planning", label: "Add task", description: "Create a backlog task" },
  { id: "add-decision", group: "Planning", label: "Add decision", description: "Create a decision log entry" },
  { id: "add-warmap-node", group: "WarMap", label: "Add WarMap node", description: "Place a new node on the Overview canvas" },
  { id: "fit-warmap", group: "WarMap", label: "Fit WarMap view", description: "Fit visible WarMap nodes into the canvas" },
  { id: "toggle-snap", group: "WarMap", label: "Toggle snap", description: "Turn WarMap snap mode on or off" },
  { id: "open-notebook-focus", group: "Notebook", label: "Open Notebook focus", description: "Expand notebook into a full workspace" },
  { id: "open-planning-focus", group: "Planning", label: "Open Planning focus", description: "Expand planning control into workstream mode" },
  { id: "open-warmap-fullscreen", group: "WarMap", label: "Open WarMap fullscreen", description: "Focus the WarMap canvas" },
  { id: "open-timeline-fullscreen", group: "Panels", label: "Open Timeline fullscreen", description: "Focus the activity timeline" },
  { id: "show-all-panels", group: "Panels", label: "Show all panels", description: "Bring every hidden workspace panel back" },
  { id: "reset-layout", group: "Panels", label: "Reset layout", description: "Restore the default workspace layout" },
  { id: "open-shortcuts-docs", group: "Workspace", label: "Open shortcuts documentation", description: "Open the full shortcuts and commands reference" },
  { id: "export-json", group: "Workspace", label: "Export JSON", description: "Download the current project document" },
];

export function itemsForGroup<T extends { group: ShortcutGroup }>(items: T[], group: ShortcutGroup) {
  return items.filter((item) => item.group === group);
}
