"use client";

import * as React from "react";
import { AnimatePresence, Reorder, motion, useDragControls, useReducedMotion } from "framer-motion";
import { GripVertical, Undo2 } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const SQUIRCLE = "[corner-shape:squircle]";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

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

export interface SortableListProps<T> extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  items: T[];
  getKey: (item: T) => string;
  /** The row's name, for announcements and the undo bar. */
  getLabel: (item: T) => string;
  onReorder: (items: T[]) => void;
  renderItem: (item: T, state: { index: number; lifted: boolean }) => React.ReactNode;
  /** How long the Undo bar stays, in ms. Default 6000. */
  undoFor?: number;
  /** A name for the list, for screen readers. */
  label?: string;
}

function Row<T>({
  item,
  id,
  index,
  total,
  lifted,
  label,
  onKey,
  onDragEnd,
  children,
}: {
  item: T;
  id: string;
  index: number;
  total: number;
  lifted: boolean;
  label: string;
  onKey: (e: React.KeyboardEvent) => void;
  onDragEnd: () => void;
  children: React.ReactNode;
}) {
  const controls = useDragControls();
  const reduced = useReducedMotion();
  return (
    <Reorder.Item
      as="div"
      value={item}
      id={id}
      data-sortable-key={id}
      dragListener={false}
      dragControls={controls}
      onDragEnd={onDragEnd}
      transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 40 }}
      whileDrag={{ scale: 1.02, zIndex: 10, boxShadow: "0 16px 36px -14px rgba(0,0,0,0.35)" }}
      role="listitem"
      className={cn("relative flex items-center gap-2 rounded-[12px] bg-card ring-1 ring-border", SQUIRCLE, lifted && "z-10 shadow-[0_16px_36px_-14px_rgba(0,0,0,0.35)] ring-2 ring-foreground")}
      animate={{ scale: lifted ? 1.02 : 1 }}
    >
      <button
        type="button"
        aria-label={`Reorder ${label}, ${index + 1} of ${total}`}
        aria-pressed={lifted}
        aria-describedby="sortable-help"
        onPointerDown={(e) => {
          e.preventDefault();
          controls.start(e);
        }}
        onKeyDown={onKey}
        className={cn(
          "ml-1 grid h-9 w-6 shrink-0 cursor-grab touch-none place-items-center rounded-[7px] text-muted-foreground hover:bg-muted hover:text-foreground active:cursor-grabbing",
          FOCUS,
          lifted && "bg-foreground text-background hover:bg-foreground hover:text-background",
        )}
      >
        <GripVertical className="size-4" />
      </button>
      <div className="min-w-0 flex-1 py-2.5 pr-3">{children}</div>
    </Reorder.Item>
  );
}

export function SortableList<T>({ items, getKey, getLabel, onReorder, renderItem, undoFor = 6000, label = "List", className, ...rest }: SortableListProps<T>) {
  const reduced = useReducedMotion();
  const [lifted, setLifted] = React.useState<{ key: string; from: number } | null>(null);
  const [said, setSaid] = React.useState("");
  const [undo, setUndo] = React.useState<{ before: T[]; text: string; at: number } | null>(null);
  const dragStart = React.useRef<T[] | null>(null);
  const total = items.length;

  React.useEffect(() => {
    if (!undo) return;
    const t = setTimeout(() => setUndo(null), undoFor);
    return () => clearTimeout(t);
  }, [undo, undoFor]);

  const moved = (before: T[], after: T[], key: string) => {
    const from = before.findIndex((i) => getKey(i) === key);
    const to = after.findIndex((i) => getKey(i) === key);
    if (from === to) return;
    const name = getLabel(after[to]);
    setUndo({ before, text: `Moved “${name}” from ${from + 1} to ${to + 1}`, at: Date.now() });
  };

  const keyFor = (item: T) => (e: React.KeyboardEvent) => {
    const key = getKey(item);
    const index = items.findIndex((i) => getKey(i) === key);
    const name = getLabel(item);
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      if (!lifted) {
        setLifted({ key, from: index });
        dragStart.current = items;
        setSaid(`Picked up ${name}, ${index + 1} of ${total}. Use the arrow keys to move, Space to drop, Escape to cancel.`);
      } else {
        setLifted(null);
        if (dragStart.current) moved(dragStart.current, items, key);
        setSaid(`Dropped ${name} at ${index + 1} of ${total}.`);
      }
    } else if (lifted && (e.key === "ArrowUp" || e.key === "ArrowDown" || e.key === "Home" || e.key === "End")) {
      e.preventDefault();
      const to = e.key === "Home" ? 0 : e.key === "End" ? total - 1 : Math.max(0, Math.min(total - 1, index + (e.key === "ArrowUp" ? -1 : 1)));
      if (to === index) return;
      const next = items.slice();
      const [it] = next.splice(index, 1);
      next.splice(to, 0, it);
      onReorder(next);
      setSaid(`${name} moved to ${to + 1} of ${total}.`);
      requestAnimationFrame(() => (document.querySelector(`[data-sortable-key="${CSS.escape(key)}"] button`) as HTMLElement | null)?.focus());
    } else if (lifted && e.key === "Escape") {
      e.preventDefault();
      if (dragStart.current) onReorder(dragStart.current);
      setSaid(`Put ${name} back at ${lifted.from + 1} of ${total}.`);
      setLifted(null);
    }
  };

  return (
    <div className={cn("relative", className)} {...rest}>
      <p id="sortable-help" className="sr-only">
        Press Space to pick up, the arrow keys to move, Space to drop, Escape to cancel.
      </p>
      <Reorder.Group
        axis="y"
        values={items}
        onReorder={(next) => {
          if (!dragStart.current) dragStart.current = items;
          onReorder(next);
        }}
        as="div"
        role="list"
        aria-label={label}
        className="flex flex-col gap-1.5"
      >
        {items.map((item, index) => {
          const key = getKey(item);
          return (
            <Row
                key={key}
                item={item}
                id={key}
                index={index}
                total={total}
                lifted={lifted?.key === key}
                label={getLabel(item)}
                onKey={keyFor(item)}
                onDragEnd={() => {
                  if (dragStart.current) moved(dragStart.current, items, key);
                  dragStart.current = null;
                }}
              >
                {renderItem(item, { index, lifted: lifted?.key === key })}
              </Row>
          );
        })}
      </Reorder.Group>

      <AnimatePresence>
        {undo && (
          <motion.div
            key={undo.at}
            initial={reduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: 8 }}
            className={cn("relative mt-2 flex items-center gap-2 overflow-hidden rounded-[11px] bg-foreground py-1.5 pr-1.5 pl-3 text-[12.5px] text-background", SQUIRCLE)}
          >
            <span className="min-w-0 flex-1 truncate">{undo.text}</span>
            <button
              type="button"
              onClick={() => {
                onReorder(undo.before);
                setSaid("Undone.");
                setUndo(null);
              }}
              className={cn("inline-flex h-7 items-center gap-1.5 rounded-[8px] bg-background/15 px-2.5 font-medium hover:bg-background/25", FOCUS)}
            >
              <Undo2 className="size-3.5" /> Undo
            </button>
            {!reduced && <motion.span aria-hidden className="absolute bottom-0 left-0 h-[2px] bg-background/40" initial={{ width: "100%" }} animate={{ width: 0 }} transition={{ duration: undoFor / 1000, ease: "linear" }} />}
          </motion.div>
        )}
      </AnimatePresence>
      <p className="sr-only" aria-live="assertive">
        {said}
      </p>
    </div>
  );
}

export default SortableList;
