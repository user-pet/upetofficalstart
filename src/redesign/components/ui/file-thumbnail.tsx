import * as React from "react";
import { File as FileIcon, FileAudio, FileImage, FileSpreadsheet, FileText, FileVideo, Type } from "lucide-react";
import { cn } from "@/lib/utils";

// A small square for a file: the picture itself when there is one,
// otherwise an icon for the kind of file.
type FileThumbnailProps = {
  file: { name: string; type: string };
  previewImageUrl?: string | null;
  className?: string;
};

function iconFor({ name, type }: { name: string; type: string }) {
  const lower = name.toLowerCase();
  if (type.startsWith("image/")) return FileImage;
  if (type.startsWith("video/")) return FileVideo;
  if (type.startsWith("audio/")) return FileAudio;
  if (/\.(woff2?|ttf|otf)$/.test(lower) || type.startsWith("font/")) return Type;
  if (/\.(csv|xlsx?)$/.test(lower) || type.includes("spreadsheet") || type === "text/csv") return FileSpreadsheet;
  if (/\.(pdf|docx?|txt|md)$/.test(lower) || type.startsWith("text/") || type.includes("pdf") || type.includes("word")) return FileText;
  return FileIcon;
}

export function FileThumbnail({ file, previewImageUrl, className }: FileThumbnailProps) {
  if (previewImageUrl) {
    return <img src={previewImageUrl} alt="" className={cn("object-cover", className)} />;
  }
  const Icon = iconFor(file);
  return (
    <span className={cn("grid place-items-center bg-muted text-muted-foreground", className)} aria-hidden="true">
      <Icon className="size-4" />
    </span>
  );
}

export default FileThumbnail;
