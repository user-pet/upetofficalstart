import { useSyncExternalStore } from "react";

// Which extra page the editor's live preview shows, by page id ('' is the
// profile itself). The Pages tab sets it while a page is open, and the page
// dots inside the preview set it too, so both always agree.
let current = "";
const listeners = new Set();

export function setPreviewPage(id) {
  const next = id || "";
  if (next === current) return;
  current = next;
  listeners.forEach((listener) => listener());
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const usePreviewPage = () => useSyncExternalStore(subscribe, () => current, () => "");
