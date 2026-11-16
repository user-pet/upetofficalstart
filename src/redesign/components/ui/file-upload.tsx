"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Link2,
  Loader2,
  RotateCw,
  Upload,
  X,
} from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const FONT_STACK =
  'var(--font-sans, "Geist", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif)';

const SQUIRCLE = "[corner-shape:squircle]";

const TRAY =
  "rounded-[26px] p-1.5 [corner-shape:squircle] bg-[var(--tray,#f0f0f0)] dark:bg-[var(--tray,#0e0e10)]";

const TRAY_CARD =
  "rounded-[20px] [corner-shape:squircle] bg-card ring-1 ring-border shadow-[0_1px_2px_rgb(0_0_0/0.05),0_4px_12px_-6px_rgb(0_0_0/0.08)] dark:shadow-[0_1px_2px_rgb(0_0_0/0.5),0_4px_12px_-6px_rgb(0_0_0/0.5)]";

const FLAT_CARD =
  "overflow-hidden rounded-[22px] [corner-shape:squircle] bg-card ring-1 ring-border shadow-[0_1px_2px_rgb(0_0_0/0.05)] dark:shadow-[0_1px_2px_rgb(0_0_0/0.4)]";

const STRIP = {
  layered: "flex min-h-11 items-center justify-between gap-3 px-3 pt-1.5 pb-0.5",
  flat: "flex min-h-11 items-center justify-between gap-3 border-t border-border/70 bg-foreground/[0.02] px-4 py-2",
} as const;

type Look = "layered" | "flat";

const EDGE = "ring-1 ring-inset ring-border";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

const SPRING = {
  type: "spring",
  stiffness: 420,
  damping: 34,
  mass: 0.8,
} as const;

const SOFT = { type: "spring", stiffness: 300, damping: 30 } as const;

const FOLD = { duration: 0.22, ease: [0.22, 1, 0.36, 1] } as const;

const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: ["figure", "title", "body", "sub", "dense", "meta", "chip", "micro"] }],
      shadow: [{ shadow: ["float", "overlay"] }],
    },
  },
});

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface DismissOptions {
  /** Whether the surface is open and should listen. */
  active?: boolean;
  /** Close on Escape. Default true. */
  escapeKey?: boolean;
  /** Close on a pointer press outside the surface. Default true. */
  outsidePress?: boolean;
  /**
   * The trigger. Presses on it are ignored, so a click on an open toggle
   * closes it once via its own handler rather than closing and reopening.
   */
  triggerRef?: React.RefObject<HTMLElement | null>;
}

const escapeLayers: object[] = [];

function useDismiss(
  ref: React.RefObject<HTMLElement | null>,
  onDismiss: () => void,
  {
    active = true,
    escapeKey = true,
    outsidePress = true,
    triggerRef,
  }: DismissOptions = {},
) {
  const handler = React.useRef(onDismiss);
  React.useEffect(() => {
    handler.current = onDismiss;
  });

  React.useEffect(() => {
    if (!active) return;
    const layer = {};
    if (escapeKey) escapeLayers.push(layer);

    function onKeyDown(e: KeyboardEvent) {
      if (!escapeKey || e.key !== "Escape") return;
      if (e.defaultPrevented) return;
      if (escapeLayers[escapeLayers.length - 1] !== layer) return;
      e.preventDefault();
      handler.current();
    }

    function onPointerDown(e: PointerEvent) {
      if (!outsidePress) return;
      const target = e.target as Node | null;
      if (!target) return;
      if (ref.current?.contains(target)) return;
      if (triggerRef?.current?.contains(target)) return;
      if (!document.body.contains(target)) return;
      handler.current();
    }

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => {
      const at = escapeLayers.indexOf(layer);
      if (at !== -1) escapeLayers.splice(at, 1);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown, true);
    };
  }, [active, escapeKey, outsidePress, ref, triggerRef]);
}

let locks = 0;
let restore: { overflow: string; paddingRight: string; rootOverflow: string } | null = null;

function useScrollLock(active = true) {
  React.useEffect(() => {
    if (!active) return;
    if (typeof document === "undefined") return;

    if (locks === 0) {
      const body = document.body;
      restore = {
        overflow: body.style.overflow,
        paddingRight: body.style.paddingRight,
        rootOverflow: document.documentElement.style.overflow,
      };
      const gap = window.innerWidth - document.documentElement.clientWidth;
      if (gap > 0) {
        const current = parseFloat(getComputedStyle(body).paddingRight) || 0;
        body.style.paddingRight = `${current + gap}px`;
      }
      body.style.overflow = "hidden";
      document.documentElement.style.overflow = "hidden";
    }
    locks += 1;

    return () => {
      locks -= 1;
      if (locks === 0 && restore) {
        document.body.style.overflow = restore.overflow;
        document.body.style.paddingRight = restore.paddingRight;
        document.documentElement.style.overflow = restore.rootOverflow;
        restore = null;
      }
    };
  }, [active]);
}

const FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
  "audio[controls]",
  "video[controls]",
  "[contenteditable]:not([contenteditable='false'])",
].join(",");

function isVisible(el: HTMLElement) {
  if (el.hidden) return false;
  if (el.getAttribute("aria-hidden") === "true") return false;
  if (el.offsetParent === null && getComputedStyle(el).position !== "fixed") {
    return false;
  }
  return true;
}

function focusable(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(isVisible);
}

interface FocusTrapOptions {
  /** Whether the trap is live. Pass the dialog's `open` state. */
  active?: boolean;
  /**
   * Where focus lands when the trap opens. Defaults to the first focusable
   * element. Pass a ref to direct it somewhere more useful — the primary
   * action, or an input the user is expected to type into.
   */
  initialFocus?: React.RefObject<HTMLElement | null>;
  /**
   * Where focus returns when the trap closes. Defaults to whatever was focused
   * before it opened, which is almost always the trigger.
   */
  returnFocus?: React.RefObject<HTMLElement | null>;
}

function useFocusTrap(
  ref: React.RefObject<HTMLElement | null>,
  { active = true, initialFocus, returnFocus }: FocusTrapOptions = {},
) {
  const restoreTo = React.useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    const root = ref.current;
    if (!active || !root) return;

    restoreTo.current =
      returnFocus?.current ?? (document.activeElement as HTMLElement | null);

    if (!root.contains(document.activeElement)) {
      const target = initialFocus?.current ?? focusable(root)[0] ?? root;
      if (target === root && !root.hasAttribute("tabindex")) {
        root.setAttribute("tabindex", "-1");
      }
      requestAnimationFrame(() => target.focus({ preventScroll: true }));
    }

    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Tab" || !root) return;
      const items = focusable(root);
      if (items.length === 0) {
        e.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const current = document.activeElement as HTMLElement | null;

      if (!current || !root.contains(current)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus({ preventScroll: true });
        return;
      }
      if (e.shiftKey && current === first) {
        e.preventDefault();
        last.focus({ preventScroll: true });
      } else if (!e.shiftKey && current === last) {
        e.preventDefault();
        first.focus({ preventScroll: true });
      }
    }

    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      const back = restoreTo.current;
      if (back && document.body.contains(back)) {
        const now = document.activeElement;
        if (!now || now === document.body || root.contains(now)) {
          back.focus({ preventScroll: true });
        }
      }
    };
  }, [active, ref, initialFocus, returnFocus]);
}

export type UploadStatus = "queued" | "uploading" | "done" | "error";

export type UploadItem = {
  id: string;
  name: string;
  /** Total size in bytes. 0 when a URL import has not reported one. */
  size: number;
  /** Bytes transferred so far. */
  loaded: number;
  status: UploadStatus;
  /** Why it failed, in words the user can act on. */
  error?: string;
  /**
   * Whether retrying could work. A dropped connection, yes; a 60 MB file
   * against a 50 MB limit, no — offering Retry there just wastes a click.
   */
  retriable?: boolean;
  /** Object URL for an image, or a remote thumbnail. */
  preview?: string;
  /** Where the finished file lives, once the uploader reports it. */
  url?: string;
  source: "file" | "url";
  /** The browser File, when there is one — yours to send. */
  file?: File;
};

export type Uploader = (
  item: UploadItem,
  ctx: { onProgress: (loaded: number) => void; signal: AbortSignal },
) => Promise<{ url?: string } | void>;

export type FileUploadProps = {
  /**
   * "layered" (default): the card rests in a lit tray, the status strip in the
   * tray's margin. "flat": one card with a hairline edge and the strip as its
   * floor — for a page or dialog that already frames it.
   */
  look?: Look;
  /** Heading above the card. Leave it out inline, where a label already names it. */
  title?: string;
  description?: string;
  /** Accepted types, as extensions or MIME patterns: [".pdf", "image/*"]. */
  accept?: string[];
  /** Largest file allowed, in bytes. */
  maxSize?: number;
  /** Cap on rows; further files are rejected with a reason. */
  maxFiles?: number;
  multiple?: boolean;
  /** Files already attached — when editing a saved record, say. They are not re-sent. */
  initialItems?: UploadItem[];
  /** Show the "import from URL" field under the drop zone. */
  allowUrlImport?: boolean;
  /**
   * Start sending the moment a file is added. Off means files wait in the
   * queue until the user presses Upload — which is the right default when
   * the upload is expensive, or when they are still assembling the set.
   */
  autoUpload?: boolean;
  /** Hide the bottom action bar entirely, e.g. when the page has its own. */
  showActions?: boolean;
  /** Label on the primary button once everything has finished. */
  submitLabel?: string;
  /** Called when the user confirms the finished set. */
  onSubmit?: (items: UploadItem[]) => void;
  /** Drives the actual transfer. Omit and a demo uploader stands in. */
  uploader?: Uploader;
  /** Height of the scrolling list before it scrolls. */
  maxHeight?: number;
  onChange?: (items: UploadItem[]) => void;
  onComplete?: (item: UploadItem) => void;
  onRemove?: (item: UploadItem) => void;
  /** Rendered under the list — a submit button, usually. */
  footer?: React.ReactNode;
  /** Given, the header grows a close button. Set for you inside the dialog. */
  onClose?: () => void;
  className?: string;
};

const uid = () => Math.random().toString(36).slice(2, 10);

export function formatBytes(bytes: number) {
  if (!bytes) return "0 KB";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  const mb = kb / 1024;
  return `${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`;
}

function formatEta(seconds: number) {
  if (!isFinite(seconds) || seconds <= 0) return null;
  if (seconds < 60) return `${Math.ceil(seconds)}s left`;
  const m = Math.floor(seconds / 60);
  return `${m}m ${Math.ceil(seconds % 60)}s left`;
}

function extOf(name: string) {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1).toUpperCase().slice(0, 4) : "FILE";
}

function matches(file: { name: string; type: string }, accept: string[]) {
  if (!accept.length) return true;
  const ext = "." + (file.name.split(".").pop() ?? "").toLowerCase();
  return accept.some((a) => {
    const rule = a.trim().toLowerCase();
    if (rule.startsWith(".")) return ext === rule;
    if (rule.endsWith("/*")) return file.type.startsWith(rule.slice(0, -1));
    return file.type === rule;
  });
}

function acceptLabel(accept: string[]) {
  const names = accept.map((a) =>
    a.startsWith(".")
      ? a.slice(1).toUpperCase()
      : a.endsWith("/*")
        ? a.slice(0, -2).toUpperCase()
        : (a.split("/").pop() ?? a).toUpperCase(),
  );
  const seen = [...new Set(names)];
  if (seen.length < 2) return seen[0] ?? "Any";
  return seen.slice(0, -1).join(", ") + " and " + seen[seen.length - 1];
}

export const simulateUpload: Uploader = (item, { onProgress, signal }) =>
  new Promise((resolve, reject) => {
    const total = item.size || 1024 * 512;
    const rate = 1_400_000;
    let loaded = item.loaded;
    let last = performance.now();

    const tick = () => {
      if (signal.aborted) return reject(new DOMException("Aborted", "AbortError"));
      const now = performance.now();
      loaded = Math.min(total, loaded + ((now - last) / 1000) * rate);
      last = now;
      onProgress(loaded);
      if (loaded >= total) return resolve({});
      raf = requestAnimationFrame(tick);
    };

    let raf = requestAnimationFrame(tick);
    signal.addEventListener("abort", () => cancelAnimationFrame(raf), { once: true });
  });

const EXT_TINT: Record<string, string> = {
  PDF: "bg-destructive-soft text-destructive",
  DOC: "bg-info-soft text-info",
  DOCX: "bg-info-soft text-info",
  CSV: "bg-success-soft text-success",
  XLS: "bg-success-soft text-success",
  XLSX: "bg-success-soft text-success",
  PNG: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  JPG: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  JPEG: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  WEBP: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  GIF: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  MP4: "bg-warning-fill/15 text-warning",
  MOV: "bg-warning-fill/15 text-warning",
};

const tintFor = (ext: string) => EXT_TINT[ext] ?? "bg-muted text-muted-foreground";

function Sheet({ ext, className }: { ext: string; className?: string }) {
  return (
    <span aria-hidden className={cn("relative block h-10 w-8 shrink-0", className)}>
      <svg viewBox="0 0 32 40" fill="none" className="absolute inset-0 h-full w-full">
        <path
          d="M5 .75h15.6l10.65 10.65V35A4.25 4.25 0 0 1 27 39.25H5A4.25 4.25 0 0 1 .75 35V5A4.25 4.25 0 0 1 5 .75Z"
          className="fill-card stroke-foreground/20"
          strokeWidth="1.5"
        />
        <path d="M20.6.75V7.4a4 4 0 0 0 4 4h6.65" className="stroke-foreground/20" strokeWidth="1.5" />
      </svg>
      <span
        className={cn(
          "absolute bottom-[7px] left-[3px] rounded-[3px] px-[3px] text-[7.5px] leading-[11px] font-semibold tracking-[0.02em]",
          tintFor(ext),
        )}
      >
        {ext}
      </span>
    </span>
  );
}

function Thumb({ item }: { item: UploadItem }) {
  const [broken, setBroken] = React.useState(false);

  if (item.preview && !broken) {
    return (
      <img
        src={item.preview}
        alt=""
        draggable={false}
        onError={() => setBroken(true)}
        className={cn("h-10 w-8 shrink-0 rounded-[6px] object-cover", SQUIRCLE, EDGE)}
      />
    );
  }

  return <Sheet ext={extOf(item.name)} />;
}

function DropMark({ state }: { state: "rest" | "hover" | "drag" }) {
  const reduced = useReducedMotion();
  const fan = state === "drag" ? 1 : state === "hover" ? 0.45 : 0;
  const move = (r: number, x: number, y: number) =>
    reduced ? {} : { rotate: r * (1 + fan), x: x * (1 + fan * 1.6), y: y - fan * 3 };

  return (
    <span aria-hidden className="relative mb-4 grid h-14 w-20 place-items-center">
      <motion.span
        className="absolute"
        initial={false}
        animate={move(-14, -17, 3)}
        transition={SPRING}
      >
        <Sheet ext="PDF" className="opacity-90" />
      </motion.span>
      <motion.span
        className="absolute"
        initial={false}
        animate={move(14, 17, 3)}
        transition={SPRING}
      >
        <Sheet ext="PNG" className="opacity-90" />
      </motion.span>
      <motion.span
        initial={false}
        animate={reduced ? {} : { y: -fan * 4, scale: 1 + fan * 0.05 }}
        transition={SPRING}
        className={cn(
          "relative grid h-11 w-11 place-items-center rounded-[12px] bg-card text-foreground/80",
          SQUIRCLE,
          "ring-1 ring-border shadow-[0_6px_16px_-6px_rgb(0_0_0/0.18)] dark:shadow-[0_6px_16px_-6px_rgb(0_0_0/0.6)]",
        )}
      >
        <Upload className="h-[18px] w-[18px]" strokeWidth={1.75} />
      </motion.span>
    </span>
  );
}

const ICON_BUTTON = cn(
  "grid h-8 w-8 place-items-center rounded-[9px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
  SQUIRCLE,
  FOCUS,
);

const Row = React.forwardRef<
  HTMLLIElement,
  {
    item: UploadItem;
    onCancel: () => void;
    onRetry: () => void;
    onRemove: () => void;
  }
>(function Row({ item, onCancel, onRetry, onRemove }, ref) {
  const reduced = useReducedMotion();
  const pending = item.status === "queued";
  const busy = item.status === "uploading";
  const failed = item.status === "error";
  const pct = item.size ? Math.min(100, (item.loaded / item.size) * 100) : 0;
  const stalled = failed && item.retriable && item.loaded > 0;

  const startedRef = React.useRef(0);
  if (item.status === "uploading" && !startedRef.current) startedRef.current = performance.now();
  if (item.status !== "uploading") startedRef.current = 0;
  let eta: string | null = null;
  if (item.status === "uploading" && item.loaded > 0 && startedRef.current) {
    const elapsed = (performance.now() - startedRef.current) / 1000;
    const rate = item.loaded / Math.max(0.25, elapsed);
    eta = formatEta((item.size - item.loaded) / Math.max(1, rate));
  }

  return (
    <motion.li
      ref={ref}
      layout={!reduced}
      initial={reduced ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduced ? { opacity: 0 } : { opacity: 0, x: -10 }}
      transition={reduced ? { duration: 0 } : SPRING}
      className="flex list-none items-center gap-3.5 border-t border-border/70 py-3.5 first:border-t-0"
    >
      <Thumb item={item} />

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="m-0 truncate text-[14px] font-medium tracking-[-0.005em] text-foreground">
            {item.name}
          </p>
          {item.source === "url" ? (
            <Link2 aria-hidden className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
          ) : null}
          {item.status === "done" ? (
            <Check aria-label="Uploaded" className="h-3.5 w-3.5 shrink-0 text-muted-foreground" strokeWidth={2.25} />
          ) : null}
        </div>

        <p
          className={cn(
            "m-0 mt-0.5 truncate text-[13px] tabular-nums",
            failed ? "text-destructive" : "text-muted-foreground",
          )}
        >
          {failed
            ? item.error
            : pending
              ? `${formatBytes(item.size)} · Ready to upload`
              : busy
                ? `${formatBytes(item.loaded)} of ${formatBytes(item.size)}${eta ? ` · ${eta}` : ""}`
                : formatBytes(item.size)}
        </p>

        <AnimatePresence initial={false}>
          {busy || stalled ? (
            <motion.div
              initial={reduced ? false : { opacity: 0, height: 0, marginTop: 0 }}
              animate={{ opacity: 1, height: 5, marginTop: 8 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, height: 0, marginTop: 0 }}
              transition={reduced ? { duration: 0 } : SOFT}
              role="progressbar"
              aria-label={`${item.name} upload progress`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(pct)}
              className="overflow-hidden rounded-full bg-foreground/[0.07]"
            >
              <motion.div
                className={cn("h-full rounded-full", stalled ? "bg-destructive" : "bg-info")}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.18, ease: "linear" }}
              />
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      <div className="-mr-1 flex shrink-0 items-center gap-0.5">
        {failed && item.retriable ? (
          <button type="button" onClick={onRetry} aria-label={`Retry ${item.name}`} className={ICON_BUTTON}>
            <RotateCw className="h-4 w-4" />
          </button>
        ) : null}
        <button
          type="button"
          onClick={busy ? onCancel : onRemove}
          aria-label={busy ? `Cancel ${item.name}` : `Remove ${item.name}`}
          className={ICON_BUTTON}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </motion.li>
  );
});

export const FileUpload = React.forwardRef<HTMLDivElement, FileUploadProps>(function FileUpload(
  {
    look = "layered",
    title,
    description,
    initialItems,
    accept = ["image/jpeg", "image/png", "application/pdf", "video/mp4"],
    maxSize = 50 * 1024 * 1024,
    maxFiles,
    multiple = true,
    allowUrlImport = false,
    uploader = simulateUpload,
    autoUpload = true,
    showActions = true,
    submitLabel,
    onSubmit,
    maxHeight = 260,
    onChange,
    onComplete,
    onRemove,
    footer,
    onClose,
    className,
  },
  ref,
) {
  const reduced = useReducedMotion();
  const [items, setItems] = React.useState<UploadItem[]>(() => initialItems ?? []);
  const [dragging, setDragging] = React.useState(false);
  const [hovering, setHovering] = React.useState(false);
  const urlId = React.useId();
  const [urlValue, setUrlValue] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  const depth = React.useRef(0);

  const controllers = React.useRef(new Map<string, AbortController>());
  const objectUrls = React.useRef(new Set<string>());

  const latest = React.useRef(items);
  latest.current = items;

  const listRef = React.useRef<HTMLUListElement | null>(null);
  const [spill, setSpill] = React.useState(false);
  const trackScroll = React.useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    setSpill(el.scrollHeight - el.scrollTop - el.clientHeight > 4);
  }, []);
  React.useLayoutEffect(trackScroll, [items, trackScroll]);

  React.useEffect(
    () => () => {
      controllers.current.forEach((c) => c.abort());
      objectUrls.current.forEach((u) => URL.revokeObjectURL(u));
    },
    [],
  );

  const patch = React.useCallback(
    (id: string, next: Partial<UploadItem>) => {
      setItems((list) => {
        const out = list.map((i) => (i.id === id ? { ...i, ...next } : i));
        onChange?.(out);
        return out;
      });
    },
    [onChange],
  );

  const start = React.useCallback(
    async (item: UploadItem) => {
      const controller = new AbortController();
      controllers.current.set(item.id, controller);
      patch(item.id, { status: "uploading", error: undefined });

      try {
        const res = await uploader(
          { ...item, status: "uploading" },
          {
            onProgress: (loaded) => patch(item.id, { loaded: Math.max(0, loaded) }),
            signal: controller.signal,
          },
        );
        patch(item.id, {
          status: "done",
          loaded: item.size,
          url: (res && "url" in res ? res.url : undefined) ?? item.url,
        });
        const done = latest.current.find((i) => i.id === item.id);
        if (done) onComplete?.({ ...done, status: "done" });
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
        patch(item.id, {
          status: "error",
          retriable: true,
          error: err instanceof Error && err.message ? err.message : "Upload failed",
        });
      } finally {
        controllers.current.delete(item.id);
      }
    },
    [patch, uploader, onComplete],
  );

  const add = React.useCallback(
    (files: File[]) => {
      if (!files.length) return;
      const room =
        maxFiles === undefined ? Infinity : Math.max(0, maxFiles - latest.current.length);

      const next: UploadItem[] = [];
      files.slice(0, multiple ? files.length : 1).forEach((file, i) => {
        const base: UploadItem = {
          id: uid(),
          name: file.name,
          size: file.size,
          loaded: 0,
          status: "queued",
          source: "file",
          file,
        };

        if (i >= room) {
          next.push({ ...base, status: "error", error: `Limit of ${maxFiles} files reached` });
          return;
        }
        if (!matches(file, accept)) {
          next.push({ ...base, status: "error", error: `${extOf(file.name)} files aren't accepted` });
          return;
        }
        if (file.size > maxSize) {
          next.push({
            ...base,
            status: "error",
            error: `Too large: ${formatBytes(file.size)} of ${formatBytes(maxSize)} allowed`,
          });
          return;
        }

        if (file.type.startsWith("image/")) {
          const url = URL.createObjectURL(file);
          objectUrls.current.add(url);
          base.preview = url;
        }
        next.push(base);
      });

      setItems((list) => {
        const out = multiple ? [...next].reverse().concat(list) : next;
        onChange?.(out);
        return out;
      });
      if (autoUpload) next.filter((i) => i.status === "queued").forEach(start);
    },
    [accept, autoUpload, maxFiles, maxSize, multiple, onChange, start],
  );

  const addUrl = React.useCallback(
    (raw: string) => {
      const value = raw.trim();
      if (!value) return;
      let name = value;
      try {
        const parsed = new URL(value);
        name = decodeURIComponent(parsed.pathname.split("/").filter(Boolean).pop() ?? parsed.hostname);
      } catch {
        const bad: UploadItem = {
          id: uid(),
          name: value.slice(0, 60),
          size: 0,
          loaded: 0,
          status: "error",
          error: "That doesn't look like a valid link",
          source: "url",
        };
        setItems((list) => [bad, ...list]);
        setUrlValue("");
        return;
      }

      const item: UploadItem = {
        id: uid(),
        name: name || "Linked file",
        size: 900 * 1024,
        loaded: 0,
        status: "queued",
        source: "url",
        url: value,
      };
      setItems((list) => {
        const out = [item, ...list];
        onChange?.(out);
        return out;
      });
      setUrlValue("");
      if (autoUpload) start(item);
    },
    [autoUpload, onChange, start],
  );

  const remove = React.useCallback(
    (item: UploadItem) => {
      controllers.current.get(item.id)?.abort();
      controllers.current.delete(item.id);
      if (item.preview && objectUrls.current.has(item.preview)) {
        URL.revokeObjectURL(item.preview);
        objectUrls.current.delete(item.preview);
      }
      setItems((list) => {
        const out = list.filter((i) => i.id !== item.id);
        onChange?.(out);
        return out;
      });
      onRemove?.(item);
    },
    [onChange, onRemove],
  );

  const cancelAll = React.useCallback(() => {
    latest.current
      .filter((i) => i.status === "uploading" || i.status === "queued")
      .forEach(remove);
  }, [remove]);

  const clearAll = React.useCallback(() => {
    latest.current.forEach(remove);
  }, [remove]);

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    depth.current = 0;
    setDragging(false);
    add(Array.from(e.dataTransfer.files ?? []));
  };

  const onPaste = (e: React.ClipboardEvent) => {
    const files = Array.from(e.clipboardData?.files ?? []);
    if (files.length) {
      e.preventDefault();
      add(files);
    }
  };

  const pending = items.filter((i) => i.status === "queued");
  const sending = items.filter((i) => i.status === "uploading");
  const active = [...sending, ...pending];
  const done = items.filter((i) => i.status === "done");
  const failed = items.filter((i) => i.status === "error");
  const totalBytes = items.reduce((n, i) => n + (i.status === "error" ? 0 : i.size), 0);
  const loadedBytes = items.reduce((n, i) => n + (i.status === "error" ? 0 : i.loaded), 0);

  const tray = look === "layered";
  const settled = done.length + failed.length === items.length;

  const status = !items.length
    ? { icon: null, text: "No files yet" }
    : sending.length
      ? {
          icon: <Loader2 aria-hidden className="h-3.5 w-3.5 animate-spin" />,
          text: `${done.length} of ${done.length + active.length} uploaded · ${formatBytes(loadedBytes)} of ${formatBytes(totalBytes)}`,
        }
      : pending.length
        ? {
            icon: <Clock aria-hidden className="h-3.5 w-3.5" />,
            text: `${pending.length} ready to upload · ${formatBytes(totalBytes)}`,
          }
        : failed.length
          ? {
              icon: <AlertTriangle aria-hidden className="h-3.5 w-3.5" />,
              text: `${done.length} of ${items.length} uploaded`,
            }
          : {
              icon: <CheckCircle2 aria-hidden className="h-3.5 w-3.5" />,
              text: `${done.length === 1 ? "1 file" : `All ${done.length} files`} uploaded · ${formatBytes(totalBytes)}`,
            };

  const primary = !showActions || footer
    ? null
    : pending.length && !sending.length
      ? `Upload ${pending.length} file${pending.length > 1 ? "s" : ""}`
      : (onSubmit || onClose) && done.length && settled
        ? (submitLabel ?? "Attach files")
        : null;

  return (
    <div
      ref={ref}
      data-file-upload=""
      data-look={look}
      style={{ fontFamily: FONT_STACK }}
      className={cn(
        "w-full max-w-[440px] text-foreground antialiased",
        tray ? TRAY : FLAT_CARD,
        className,
      )}
    >
      {title || onClose ? (
        <div className={cn("flex items-start gap-3", tray ? "px-3 pt-2 pb-3" : "px-4 pt-4 pb-1")}>
          <div className="min-w-0 flex-1 pt-0.5">
            {title ? <h2 className="m-0 text-[15px] font-medium tracking-[-0.01em]">{title}</h2> : null}
            {description ? (
              <p className="m-0 mt-0.5 text-[13px] text-muted-foreground">{description}</p>
            ) : null}
          </div>
          {onClose ? (
            <button type="button" onClick={onClose} aria-label="Close" className={cn("-mr-1", ICON_BUTTON)}>
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      ) : null}

      <div className={cn(tray && TRAY_CARD)}>
        <div className="p-3">
          <div
            role="button"
            tabIndex={0}
            aria-label="Choose files or drop them here"
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                inputRef.current?.click();
              }
            }}
            onPaste={onPaste}
            onPointerEnter={() => setHovering(true)}
            onPointerLeave={() => setHovering(false)}
            onDragEnter={(e) => {
              e.preventDefault();
              depth.current += 1;
              setDragging(true);
            }}
            onDragOver={(e) => e.preventDefault()}
            onDragLeave={(e) => {
              e.preventDefault();
              depth.current = Math.max(0, depth.current - 1);
              if (depth.current === 0) setDragging(false);
            }}
            onDrop={onDrop}
            className={cn(
              "relative flex cursor-pointer flex-col items-center rounded-[14px] border-[1.5px] border-dashed px-6 pt-7 pb-6 text-center transition-colors duration-200",
              SQUIRCLE,
              FOCUS,
              dragging
                ? "border-info/60 bg-info/[0.04]"
                : "border-foreground/[0.14] bg-foreground/[0.015] hover:border-foreground/25",
            )}
          >
            <DropMark state={dragging ? "drag" : hovering ? "hover" : "rest"} />

            <p className="m-0 text-[15px] font-medium tracking-[-0.01em] text-foreground">
              {dragging ? (
                "Release to upload"
              ) : (
                <>
                  Drop files here or <span className="text-info">browse</span>
                </>
              )}
            </p>
            <p className="m-0 mt-1 text-[13px] text-muted-foreground">
              {acceptLabel(accept)} · max {formatBytes(maxSize)}
            </p>

            <input
              ref={inputRef}
              type="file"
              hidden
              multiple={multiple}
              accept={accept.join(",")}
              onChange={(e) => {
                add(Array.from(e.target.files ?? []));
                e.target.value = "";
              }}
            />
          </div>

          {allowUrlImport ? (
            <div
              className={cn(
                "mt-2 flex h-10 items-center gap-2 rounded-[12px] bg-foreground/[0.03] pr-1 pl-3 ring-1 ring-inset ring-border transition-shadow focus-within:ring-foreground/25",
                SQUIRCLE,
              )}
            >
              <Link2 aria-hidden className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <label htmlFor={urlId} className="sr-only">
                Import from link
              </label>
              <input
                id={urlId}
                value={urlValue}
                onChange={(e) => setUrlValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addUrl(urlValue);
                  }
                }}
                placeholder="Or paste a link to a file"
                className="m-0 min-w-0 flex-1 border-0 bg-transparent p-0 text-[13px] text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
              <button
                type="button"
                onClick={() => addUrl(urlValue)}
                disabled={!urlValue.trim()}
                className={cn(
                  "inline-flex h-8 shrink-0 items-center rounded-[9px] px-3 text-[13px] font-medium transition-colors",
                  SQUIRCLE,
                  FOCUS,
                  urlValue.trim()
                    ? "bg-card text-foreground ring-1 ring-border hover:bg-accent"
                    : "pointer-events-none text-muted-foreground",
                )}
              >
                Import
              </button>
            </div>
          ) : null}

          <AnimatePresence initial={false}>
            {items.length ? (
              <motion.div
                initial={reduced ? false : { opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
                transition={reduced ? { duration: 0 } : FOLD}
                className="overflow-hidden"
              >
                <motion.ul
                  ref={listRef}
                  layoutScroll
                  onScroll={trackScroll}
                  aria-label="Files"
                  className="relative m-0 mt-1 flex list-none flex-col overflow-y-auto px-1 [scrollbar-width:thin]"
                  style={{
                    maxHeight,
                    maskImage: spill
                      ? "linear-gradient(to bottom, #000 calc(100% - 30px), transparent)"
                      : undefined,
                    WebkitMaskImage: spill
                      ? "linear-gradient(to bottom, #000 calc(100% - 30px), transparent)"
                      : undefined,
                  }}
                >
                  <AnimatePresence initial={false} mode="popLayout">
                    {items.map((item) => (
                      <Row
                        key={item.id}
                        item={item}
                        onCancel={() => remove(item)}
                        onRetry={() => {
                          patch(item.id, { loaded: 0, error: undefined, retriable: undefined });
                          start({ ...item, loaded: 0 });
                        }}
                        onRemove={() => remove(item)}
                      />
                    ))}
                  </AnimatePresence>
                </motion.ul>
              </motion.div>
            ) : null}
          </AnimatePresence>

          {footer ? <div className="pt-3">{footer}</div> : null}
        </div>
      </div>

      <div
        className={STRIP[look]}
      >
        <p
          aria-live="polite"
          className={cn(
            "m-0 flex min-w-0 items-center gap-2 text-[13px] tabular-nums",
            failed.length && !sending.length && !pending.length ? "text-foreground/75" : "text-muted-foreground",
          )}
        >
          {status.icon}
          <span className="truncate">{status.text}</span>
        </p>

        <div className="flex shrink-0 items-center gap-1">
          {items.length ? (
            <button
              type="button"
              onClick={sending.length ? cancelAll : clearAll}
              className={cn(
                "inline-flex h-8 items-center rounded-[9px] px-2.5 text-[13px] font-medium text-foreground/70 transition-colors hover:bg-foreground/[0.05] hover:text-foreground",
                SQUIRCLE,
                FOCUS,
              )}
            >
              {sending.length ? "Cancel all" : "Clear"}
            </button>
          ) : null}

          {primary ? (
            <button
              type="button"
              onClick={() => {
                if (pending.length) return pending.forEach(start);
                onSubmit?.(latest.current.filter((i) => i.status === "done"));
                onClose?.();
              }}
              className={cn(
                "inline-flex h-8 items-center rounded-[9px] bg-foreground px-3 text-[13px] font-medium text-background transition-opacity hover:opacity-90",
                SQUIRCLE,
                FOCUS,
              )}
            >
              {primary}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
});

export type FileUploadDialogProps = FileUploadProps & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function FileUploadDialog({ open, onOpenChange, ...props }: FileUploadDialogProps) {
  const reduced = useReducedMotion();
  const [mounted, setMounted] = React.useState(false);
  const panel = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => setMounted(true), []);

  const close = React.useCallback(() => onOpenChange(false), [onOpenChange]);

  useFocusTrap(panel, { active: open });

  useDismiss(panel, close, { active: open, outsidePress: false });

  useScrollLock(open);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open ? (
        <div
          className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto p-4"
          style={{ fontFamily: FONT_STACK }}
        >
          <motion.div
            aria-hidden
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.16 }}
            onClick={() => onOpenChange(false)}
            className="absolute inset-0 bg-primary/35 backdrop-blur-[2px]"
          />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={props.title ?? "Upload files"}
            initial={reduced ? false : { opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.985 }}
            transition={reduced ? { duration: 0 } : SPRING}
            className="relative w-full max-w-[440px]"
          >
            <FileUpload
              {...props}
              onClose={() => onOpenChange(false)}
              className={cn(
                "shadow-[0_32px_70px_-20px_rgb(0_0_0/0.35)]",
                props.className,
              )}
            />
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}

export default FileUpload;
