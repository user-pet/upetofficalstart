import { Check, ChevronUp, CircleAlert, LoaderCircle } from "lucide-react";
import { useStore } from "../../lib/store";
import { describePath } from "../../lib/profileDiff";
import { Popover, PopoverContent, PopoverTrigger } from "../../components/ui/popover";

// The one save indicator in the dashboard (top bar).
export function SaveStatus() {
  const { saveState, unsavedChanges = [], isPreview } = useStore();
  const pending = unsavedChanges.length > 0;
  const [Icon, text, tone] =
    saveState === "saving" ? [LoaderCircle, "Saving…", "text-muted-foreground"]
      : saveState === "error" ? [CircleAlert, "Couldn't save", "text-danger"]
        : pending ? [null, "Unsaved changes", "text-warning"]
          : [Check, isPreview ? "Saved in this browser" : "All changes saved", "text-muted-foreground"];
  return (
    <span className={`ws-status ${tone}`} role="status" data-testid="save-status">
      {Icon ? <Icon className={`size-4 ${saveState === "saving" ? "animate-spin" : ""}`} aria-hidden="true" /> : <span className="size-2 rounded-full bg-warning" aria-hidden="true" />}
      {text}
    </span>
  );
}

export default function UnsavedBar() {
  const { unsavedChanges = [], saveChanges, revertChanges, saveState, storageError } = useStore();
  if (!unsavedChanges.length && saveState !== "error") return null;
  const count = unsavedChanges.length;
  const saving = saveState === "saving";
  const labels = [...new Set(unsavedChanges.map(describePath))];
  return (
    <div className="ws-unsaved" role="region" aria-label="Unsaved changes" data-testid="unsaved-bar">
      <span className="size-2 shrink-0 rounded-full bg-warning" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm text-foreground">{saveState === "error" ? "Your changes didn't save" : "Unsaved changes"}</p>
        {saveState === "error" && storageError ? (
          <p className="truncate text-xs text-danger">{storageError}</p>
        ) : (
          <Popover>
            <PopoverTrigger className="inline-flex items-center gap-1 text-xs tabular-nums text-faint hover:text-foreground">
              {count} {count === 1 ? "setting" : "settings"} changed · see which
              <ChevronUp className="size-3" aria-hidden="true" />
            </PopoverTrigger>
            <PopoverContent side="top" align="start" className="w-72 p-2">
              <ul className="scroll-thin max-h-64 overflow-auto">
                {labels.map((label) => (
                  <li key={label} className="rounded-sm px-2 py-1.5 text-sm text-muted-foreground">{label}</li>
                ))}
              </ul>
            </PopoverContent>
          </Popover>
        )}
      </div>
      <button
        type="button"
        onClick={revertChanges}
        disabled={saving || !count}
        className="h-9 rounded-md px-3 text-sm text-muted-foreground hover:bg-surface hover:text-foreground disabled:opacity-50"
        data-testid="unsaved-revert"
      >
        Revert
      </button>
      <button
        type="button"
        onClick={saveChanges}
        disabled={saving || !count}
        className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
        data-testid="unsaved-save"
      >
        {saving && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
        {saving ? "Saving" : saveState === "error" ? "Try again" : "Save"}
      </button>
    </div>
  );
}
