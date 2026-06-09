"use client";

import {
  Bot,
  Download,
  FileArchive,
  FileJson,
  FileUp,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import { ControlButton } from "@/components/control-button";
import {
  buildProjectPackage,
  serializeProjectExport,
} from "@/lib/project-transfer";
import { exportFile } from "@/lib/storage-adapter";
import type {
  ProjectImportPreview,
  ProjectImportResolution,
} from "@/lib/types";
import { cn } from "@/lib/utils";
import { useWarRoomStore } from "@/lib/store";

export function ProjectTransferMenu({
  compact = false,
  disabled = false,
}: {
  compact?: boolean;
  disabled?: boolean;
}) {
  const project = useWarRoomStore((state) => state.project);
  const buildFullProjectExport = useWarRoomStore(
    (state) => state.buildFullProjectExport,
  );
  const buildAiSnapshotExport = useWarRoomStore(
    (state) => state.buildAiSnapshotExport,
  );
  const previewProjectImport = useWarRoomStore(
    (state) => state.previewProjectImport,
  );
  const commitProjectImport = useWarRoomStore(
    (state) => state.commitProjectImport,
  );
  const clearProjectImportPreview = useWarRoomStore(
    (state) => state.clearProjectImportPreview,
  );
  const fileInputRef = useRef<HTMLInputElement>(null);
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const [preview, setPreview] = useState<ProjectImportPreview>();
  const [busy, setBusy] = useState(false);
  const [confirmReplace, setConfirmReplace] = useState(false);

  const slug =
    project.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") ||
    "ai-control-board-project";

  async function downloadJson(kind: "full" | "ai") {
    const envelope =
      kind === "full" ? buildFullProjectExport() : buildAiSnapshotExport();
    await exportFile(
      `${slug}${kind === "ai" ? "-ai-snapshot" : ""}.json`,
      serializeProjectExport(envelope),
      "application/json",
    );
    detailsRef.current?.removeAttribute("open");
  }

  async function downloadZip() {
    setBusy(true);
    try {
      const bytes = await buildProjectPackage(buildFullProjectExport());
      await exportFile(`${slug}.zip`, bytes, "application/zip");
      detailsRef.current?.removeAttribute("open");
    } finally {
      setBusy(false);
    }
  }

  async function importFile(file?: File) {
    if (!file) return;
    setBusy(true);
    try {
      const result = await previewProjectImport({
        filename: file.name,
        bytes: new Uint8Array(await file.arrayBuffer()),
      });
      setPreview(result);
      setConfirmReplace(false);
      detailsRef.current?.removeAttribute("open");
    } finally {
      setBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function commit(resolution: ProjectImportResolution) {
    setBusy(true);
    try {
      const result = await commitProjectImport(resolution);
      if (result.ok) closePreview();
    } finally {
      setBusy(false);
    }
  }

  function closePreview() {
    clearProjectImportPreview();
    setPreview(undefined);
    setConfirmReplace(false);
  }

  return (
    <>
      <details ref={detailsRef} className="relative">
        <summary
          title="Import or export project"
          className={cn(
            "inline-flex cursor-pointer list-none items-center justify-center rounded border border-slate-700/80 text-slate-300 hover:border-slate-500 hover:text-slate-100",
            compact ? "h-10 w-10" : "h-10 gap-2 px-4 text-sm",
            disabled && "pointer-events-none opacity-50",
          )}
        >
          <Download size={16} />
          {!compact && "Transfer"}
        </summary>
        <div className="absolute right-0 top-11 z-[70] w-72 rounded border border-slate-700 bg-board-950 p-2 shadow-2xl">
          <TransferAction
            icon={<FileArchive size={15} />}
            title="Project package ZIP"
            description="Recommended complete transfer package"
            onClick={downloadZip}
            disabled={busy || disabled}
          />
          <TransferAction
            icon={<FileJson size={15} />}
            title="Full project JSON"
            description="Complete readable and re-importable backup"
            onClick={() => downloadJson("full")}
            disabled={busy || disabled}
          />
          <TransferAction
            icon={<Bot size={15} />}
            title="AI analysis snapshot"
            description="Smaller read-only JSON without verbose history"
            onClick={() => downloadJson("ai")}
            disabled={busy || disabled}
          />
          <div className="my-2 border-t border-slate-800" />
          <TransferAction
            icon={<FileUp size={15} />}
            title="Import project"
            description="Validate a Control Board JSON or ZIP"
            onClick={() => fileInputRef.current?.click()}
            disabled={busy}
          />
        </div>
      </details>
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.zip,application/json,application/zip"
        className="hidden"
        onChange={(event) => void importFile(event.target.files?.[0])}
      />
      {preview && (
        <ImportPreviewDialog
          preview={preview}
          busy={busy}
          confirmReplace={confirmReplace}
          onRequestReplace={() => setConfirmReplace(true)}
          onCancelReplace={() => setConfirmReplace(false)}
          onCommit={commit}
          onClose={closePreview}
        />
      )}
    </>
  );
}

function TransferAction({
  icon,
  title,
  description,
  onClick,
  disabled,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex w-full gap-3 rounded px-3 py-2 text-left hover:bg-board-800 disabled:opacity-50"
    >
      <span className="mt-0.5 text-slate-400">{icon}</span>
      <span>
        <span className="block text-sm text-slate-100">{title}</span>
        <span className="block text-xs text-slate-500">{description}</span>
      </span>
    </button>
  );
}

function ImportPreviewDialog({
  preview,
  busy,
  confirmReplace,
  onRequestReplace,
  onCancelReplace,
  onCommit,
  onClose,
}: {
  preview: ProjectImportPreview;
  busy: boolean;
  confirmReplace: boolean;
  onRequestReplace: () => void;
  onCancelReplace: () => void;
  onCommit: (resolution: ProjectImportResolution) => void;
  onClose: () => void;
}) {
  const blocked = preview.errors.length > 0;
  const counts = Object.entries(preview.collectionCounts).filter(
    ([, count]) => count > 0,
  );

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-[680px] max-w-full rounded border border-slate-700 bg-board-950 p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-[11px] uppercase text-slate-500">
              Import preview
            </div>
            <h2 className="mt-1 text-lg font-semibold text-slate-100">
              {preview.project.name}
            </h2>
            <p className="mt-1 text-xs text-slate-500">{preview.filename}</p>
          </div>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-100">
            <X size={18} />
          </button>
        </div>

        <div className="mt-4 grid gap-2 text-xs sm:grid-cols-4">
          <PreviewMetric label="Format" value={preview.sourceFormat} />
          <PreviewMetric label="Schema" value={preview.schemaVersion} />
          <PreviewMetric label="App" value={preview.sourceAppVersion} />
          <PreviewMetric
            label="Exported"
            value={
              preview.exportedAt
                ? new Date(preview.exportedAt).toLocaleString()
                : "Legacy file"
            }
          />
        </div>

        <div className="mt-4 rounded border border-slate-800 bg-board-900/60 p-3">
          <div className="text-[11px] uppercase text-slate-500">
            Project contents
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {counts.length ? (
              counts.map(([name, count]) => (
                <span
                  key={name}
                  className="rounded border border-slate-700 px-2 py-1 text-xs text-slate-300"
                >
                  {name}: {count}
                </span>
              ))
            ) : (
              <span className="text-xs text-slate-500">No counts available</span>
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-400">
            <span>Events: {preview.historyCount}</span>
            <span>Checkpoints: {preview.checkpointCount}</span>
            <span>Trash: {preview.trashCount}</span>
          </div>
        </div>

        {preview.warnings.map((warning) => (
          <div
            key={warning}
            className="mt-3 rounded border border-warning-300/30 bg-warning-300/10 px-3 py-2 text-xs text-warning-100"
          >
            {warning}
          </div>
        ))}
        {preview.errors.map((error) => (
          <div
            key={error}
            className="mt-3 rounded border border-danger-400/40 bg-danger-400/10 px-3 py-2 text-xs text-danger-100"
          >
            {error}
          </div>
        ))}

        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <ControlButton variant="ghost" onClick={onClose}>
            Close
          </ControlButton>
          {!blocked && !preview.conflict && (
            <ControlButton disabled={busy} onClick={() => onCommit("replace")}>
              Import project
            </ControlButton>
          )}
          {!blocked && preview.conflict && (
            <>
              <ControlButton disabled={busy} onClick={() => onCommit("copy")}>
                Import as copy
              </ControlButton>
              {confirmReplace ? (
                <>
                  <span className="self-center text-xs text-danger-100">
                    Replace the existing project permanently?
                  </span>
                  <ControlButton variant="ghost" onClick={onCancelReplace}>
                    Keep existing
                  </ControlButton>
                  <ControlButton
                    variant="danger"
                    disabled={busy}
                    onClick={() => onCommit("replace")}
                  >
                    Confirm replace
                  </ControlButton>
                </>
              ) : (
                <ControlButton variant="danger" onClick={onRequestReplace}>
                  Replace existing
                </ControlButton>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function PreviewMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded border border-slate-800 bg-board-900 p-2">
      <div className="text-[10px] uppercase text-slate-600">{label}</div>
      <div className="mt-1 truncate text-slate-300" title={value}>
        {value}
      </div>
    </div>
  );
}
