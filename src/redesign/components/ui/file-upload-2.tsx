"use client";

import * as React from "react";
import { FileImageIcon, FileSpreadsheetIcon, FileUploadIcon, Upload01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { BorderBeam } from "border-beam";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { FileThumbnail } from "@/components/ui/file-thumbnail";

/*
 * A drop zone with a small fan of file-type cards that spread when a file is
 * dragged over, and a travelling border beam while it is. Adapted from
 * "File Upload 2" on 21st.dev, on the site tokens, with a busy state for
 * uploads, keyboard access, and preview links made only when the list shows.
 */

export type FileUploadItem = { id: string; name: string; type: string; size: number; url: string };
export type AcceptedFileType = { label: string; icon: React.ComponentProps<typeof HugeiconsIcon>["icon"] };

type FileUploadProps = {
  accept?: string;
  acceptedFileTypes?: AcceptedFileType[];
  borderBeamTheme?: React.ComponentProps<typeof BorderBeam>["theme"];
  borderBeamColor?: React.ComponentProps<typeof BorderBeam>["colorVariant"];
  showBorderBeam?: boolean;
  browseLabel?: string;
  busy?: boolean;
  busyLabel?: string;
  className?: string;
  description?: string;
  draggingLabel?: string;
  multiple?: boolean;
  showFileList?: boolean;
  title?: string;
  testid?: string;
  onFilesAccepted?: (files: File[]) => void;
  onFilesChange?: (files: FileUploadItem[]) => void;
};

const ACCEPTED_FILE_TYPES: AcceptedFileType[] = [
  { label: "Image", icon: FileImageIcon },
  { label: "PDF", icon: FileUploadIcon },
  { label: "Sheet", icon: FileSpreadsheetIcon },
];
const DEFAULT_ACCEPT = [
  ".pdf", ".doc", ".docx", ".xlsx", ".csv", ".png", ".jpg", ".jpeg",
  "application/pdf", "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/csv", "image/png", "image/jpeg",
].join(",");
const ICON_TRANSFORMS = [
  { idle: "translate(-78%, -50%) rotate(-8deg)", active: "translate(-114%, -50%) rotate(-12deg) scale(1.08)" },
  { idle: "translate(-50%, -50%) rotate(0deg)", active: "translate(-50%, -50%) rotate(0deg) scale(1.18)" },
  { idle: "translate(-22%, -50%) rotate(8deg)", active: "translate(14%, -50%) rotate(12deg) scale(1.08)" },
];

export function formatBytes(bytes: number) {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

export function matchesAccept(file: { name: string; type: string }, accept?: string) {
  if (!accept) return true;
  return accept.split(",").some((rawToken) => {
    const token = rawToken.trim().toLowerCase();
    if (!token) return false;
    if (token.startsWith(".")) return file.name.toLowerCase().endsWith(token);
    if (token.endsWith("/*")) return file.type.toLowerCase().startsWith(token.slice(0, -1));
    return file.type.toLowerCase() === token;
  });
}

function UploadIconCluster({ acceptedFileTypes, isDragging }: { acceptedFileTypes: AcceptedFileType[]; isDragging: boolean }) {
  const single = acceptedFileTypes.length === 1;
  return (
    <div className="relative h-14 w-36" aria-hidden="true">
      {acceptedFileTypes.slice(0, 3).map((item, index) => (
        <Card
          key={item.label}
          className={cn(
            "absolute left-1/2 top-1/2 grid size-12 place-items-center rounded-xl border-line bg-surface-raised text-muted-foreground shadow-none transition-[transform,color,background-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
            index === 1 && "z-10",
            isDragging && "bg-popover text-foreground",
          )}
          style={{
            transform: single
              ? `translate(-50%, -50%) scale(${isDragging ? 1.14 : 1})`
              : isDragging ? ICON_TRANSFORMS[index]?.active : ICON_TRANSFORMS[index]?.idle,
          }}
        >
          <HugeiconsIcon icon={item.icon} className="size-5" />
        </Card>
      ))}
    </div>
  );
}

export function FileUpload({
  accept = DEFAULT_ACCEPT,
  acceptedFileTypes = ACCEPTED_FILE_TYPES,
  borderBeamTheme = "dark",
  borderBeamColor = "candy",
  showBorderBeam = true,
  browseLabel = "Browse files",
  busy = false,
  busyLabel = "Uploading…",
  className,
  description = "PDF, DOC/DOCX, XLSX, CSV, PNG, or JPG",
  draggingLabel = "Drop to add",
  multiple = true,
  showFileList = true,
  title = "Click to upload or drop files",
  testid,
  onFilesAccepted,
  onFilesChange,
}: FileUploadProps) {
  const dragDepth = React.useRef(0);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = React.useState(false);
  const [files, setFiles] = React.useState<FileUploadItem[]>([]);
  const [rejection, setRejection] = React.useState<string | null>(null);

  // Free preview links when the list changes and when the component goes away.
  React.useEffect(() => () => files.forEach((file) => URL.revokeObjectURL(file.url)), [files]);

  const commitFiles = React.useCallback((next: FileList | File[]) => {
    const accepted = Array.from(next).filter((file) => matchesAccept(file, accept)).slice(0, multiple ? undefined : 1);
    if (accepted.length === 0) {
      setRejection("This file type isn't supported here.");
      return;
    }
    setRejection(null);
    onFilesAccepted?.(accepted);
    if (!showFileList && !onFilesChange) return;
    const items = accepted.map((file) => ({
      id: `${file.name}-${file.size}-${file.lastModified}`,
      name: file.name,
      type: file.type || "Unknown type",
      size: file.size,
      url: URL.createObjectURL(file),
    }));
    setFiles(items);
    onFilesChange?.(items);
  }, [accept, multiple, onFilesAccepted, onFilesChange, showFileList]);

  const open = () => { if (!busy) inputRef.current?.click(); };

  const dropzone = (
      <div
        role="button"
        tabIndex={0}
        aria-disabled={busy || undefined}
        data-testid={testid}
        data-dragging={isDragging || undefined}
        className={cn(
          "relative flex min-h-56 cursor-pointer flex-col items-center justify-center gap-5 overflow-hidden rounded-[1.125rem] border border-dashed bg-surface-sunken px-6 py-10 text-center transition-[border-color,background-color] duration-200 ease-out motion-reduce:transition-none",
          "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
          isDragging ? "border-primary bg-primary/5" : "border-line-strong hover:border-foreground/40",
          busy && "pointer-events-none opacity-60",
        )}
        onClick={open}
        onDragEnter={(event) => { event.preventDefault(); dragDepth.current += 1; setIsDragging(true); }}
        onDragLeave={(event) => { event.preventDefault(); dragDepth.current = Math.max(0, dragDepth.current - 1); if (dragDepth.current === 0) setIsDragging(false); }}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          dragDepth.current = 0;
          setIsDragging(false);
          if (!busy && event.dataTransfer.files.length > 0) commitFiles(event.dataTransfer.files);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            open();
          }
        }}
      >
        <UploadIconCluster acceptedFileTypes={acceptedFileTypes} isDragging={isDragging} />
        <div className="space-y-1">
          <div className="text-sm font-medium text-foreground">{title}</div>
          <div className="text-xs text-muted-foreground">{description}</div>
          {rejection ? <div className="text-xs text-danger" role="alert">{rejection}</div> : null}
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs text-muted-foreground">
          <HugeiconsIcon icon={Upload01Icon} className="size-3.5" aria-hidden="true" />
          <span>{busy ? busyLabel : isDragging ? draggingLabel : browseLabel}</span>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          className="hidden"
          tabIndex={-1}
          onChange={(event) => {
            if (event.target.files) {
              commitFiles(event.target.files);
              event.currentTarget.value = "";
            }
          }}
        />
      </div>
  );

  return (
    <div className={cn("space-y-3", className)}>
      {showBorderBeam ? (
        <BorderBeam active={isDragging} borderRadius={18} brightness={2.4} className="rounded-[1.125rem]" colorVariant={borderBeamColor} duration={2.4} size="md" strength={1} theme={borderBeamTheme}>
          {dropzone}
        </BorderBeam>
      ) : dropzone}
      {showFileList && files.length > 0 ? (
        <div className="rounded-xl border border-line bg-surface">
          {files.map((file) => (
            <div key={file.id} className="flex items-center gap-3 border-b border-line px-3 py-2.5 last:border-b-0">
              <FileThumbnail file={{ name: file.name, type: file.type }} previewImageUrl={file.type.startsWith("image/") ? file.url : null} className="size-10 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-foreground">{file.name}</div>
                <div className="truncate text-xs text-muted-foreground">{file.type} · {formatBytes(file.size)}</div>
              </div>
              <div className="rounded-full bg-surface-raised px-2 py-1 text-xs text-muted-foreground">Ready</div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export default FileUpload;
