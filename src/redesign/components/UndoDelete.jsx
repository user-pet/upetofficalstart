import { useEffect, useRef, useState } from "react";
import { Trash2, Undo2 } from "lucide-react";

/*
 * A delete button with a ten-second change of heart. Adapted from an undo
 * button by ashif_6672 on Uiverse.io (MIT), rebuilt in React on our tokens.
 *
 * First press arms it: the button turns into "Cancel" with a countdown.
 * Nothing is deleted until the countdown ends; pressing again cancels.
 */
const SECONDS = 10;
const DIGITS = Array.from({ length: SECONDS }, (_, i) => SECONDS - i);

export default function UndoDelete({ onDelete, label = "Delete", disabled = false, testid }) {
  const [armed, setArmed] = useState(false);
  const timer = useRef(0);
  const done = useRef(onDelete);
  done.current = onDelete;

  useEffect(() => {
    if (!armed) return undefined;
    timer.current = window.setTimeout(() => {
      setArmed(false);
      done.current?.();
    }, SECONDS * 1000);
    return () => window.clearTimeout(timer.current);
  }, [armed]);

  return (
    <button
      type="button"
      data-testid={testid}
      data-armed={armed || undefined}
      disabled={disabled}
      onClick={() => setArmed((value) => !value)}
      aria-label={armed ? `Cancel. Deleting in ${SECONDS} seconds` : label}
      className="undo-delete"
    >
      <span className="undo-delete-icon" aria-hidden="true"><Undo2 /></span>
      <span className="undo-delete-labels">
        <span className="undo-delete-go"><Trash2 aria-hidden="true" />{label}</span>
        <span className="undo-delete-cancel">Cancel</span>
      </span>
      <span className="undo-delete-timer" aria-hidden="true">
        <span className="undo-delete-digits">{DIGITS.map((n) => <span key={n}>{n}</span>)}</span>
      </span>
    </button>
  );
}
