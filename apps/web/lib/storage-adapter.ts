import { isDesktopRuntime } from "./desktop-env";

type Invoke = <T>(
  command: string,
  args?: Record<string, unknown>,
) => Promise<T>;

async function getInvoke() {
  const tauriApi = await import("@tauri-apps/api/core");
  return tauriApi.invoke as Invoke;
}

function readBrowserStorage(storageKey: string) {
  try {
    return window.localStorage.getItem(storageKey);
  } catch (error) {
    console.error("Failed to read browser storage", error);
    return null;
  }
}

function writeBrowserStorage(storageKey: string, content: string) {
  try {
    window.localStorage.setItem(storageKey, content);
  } catch (error) {
    console.error("Failed to write browser storage", error);
    throw error;
  }
}

function deleteBrowserStorage(storageKey: string) {
  try {
    window.localStorage.removeItem(storageKey);
  } catch (error) {
    console.error("Failed to delete browser storage", error);
  }
}

export async function loadRawDocument(
  storageKey: string,
): Promise<string | null> {
  if (typeof window === "undefined") return null;

  try {
    if (isDesktopRuntime()) {
      const invoke = await getInvoke();
      return await invoke<string | null>("load_document");
    }
  } catch (error) {
    console.error("Failed to load legacy document", error);
    return null;
  }

  return readBrowserStorage(storageKey);
}

export async function loadRawProjectIndex(
  storageKey: string,
): Promise<string | null> {
  if (typeof window === "undefined") return null;

  try {
    if (isDesktopRuntime()) {
      const invoke = await getInvoke();
      return await invoke<string | null>("load_project_index");
    }
  } catch (error) {
    console.error("Failed to load project index", error);
    throw error;
  }

  return readBrowserStorage(storageKey);
}

export async function saveRawProjectIndex(
  storageKey: string,
  content: string,
): Promise<void> {
  if (typeof window === "undefined") return;

  try {
    if (isDesktopRuntime()) {
      const invoke = await getInvoke();
      await invoke<void>("save_project_index", { content });
      return;
    }

    writeBrowserStorage(storageKey, content);
  } catch (error) {
    console.error("Failed to save project index", error);
    throw error;
  }
}

export async function loadRawProjectDocument(
  storageKey: string,
  projectId: string,
): Promise<string | null> {
  if (typeof window === "undefined") return null;

  try {
    if (isDesktopRuntime()) {
      const invoke = await getInvoke();
      return await invoke<string | null>("load_project_document", { projectId });
    }
  } catch (error) {
    console.error("Failed to load project document", error);
    throw error;
  }

  return readBrowserStorage(storageKey);
}

export async function saveRawProjectDocument(
  storageKey: string,
  projectId: string,
  content: string,
): Promise<void> {
  if (typeof window === "undefined") return;

  try {
    if (isDesktopRuntime()) {
      const invoke = await getInvoke();
      await invoke<void>("save_project_document", { projectId, content });
      return;
    }

    writeBrowserStorage(storageKey, content);
  } catch (error) {
    console.error("Failed to save project document", error);
    throw error;
  }
}

export async function deleteRawProjectDocument(
  storageKey: string,
  projectId: string,
): Promise<void> {
  if (typeof window === "undefined") return;

  try {
    if (isDesktopRuntime()) {
      const invoke = await getInvoke();
      await invoke<void>("delete_project_document", { projectId });
      return;
    }
  } catch (error) {
    console.error("Failed to delete project document", error);
    return;
  }

  deleteBrowserStorage(storageKey);
}

export async function exportJsonFile(
  filename: string,
  content: string,
): Promise<void> {
  return exportFile(filename, content, "application/json");
}

export async function exportFile(
  filename: string,
  content: string | Uint8Array,
  mediaType = "application/octet-stream",
): Promise<void> {
  if (typeof window === "undefined") return;

  if (isDesktopRuntime()) {
    const invoke = await getInvoke();
    if (typeof content === "string") {
      await invoke<void>("export_document", { filename, content });
    } else {
      await invoke<void>("export_binary_document", {
        filename,
        bytes: Array.from(content),
      });
    }
    return;
  }

  const blobContent =
    typeof content === "string" ? content : new Uint8Array(content).buffer;
  const blob = new Blob([blobContent], { type: mediaType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}
