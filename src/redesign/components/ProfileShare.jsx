import { useEffect, useState } from "react";
import { Share2, QrCode, Copy, Check, Flag } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogTitle } from "./ui/dialog";

// Builds the QR code as an SVG path; the library loads only when asked for.
function useQr(text, enabled) {
  const [qr, setQr] = useState(null);
  useEffect(() => {
    if (!enabled) return undefined;
    let active = true;
    import("qrcode-generator").then(({ default: qrcode }) => {
      const code = qrcode(0, "M");
      code.addData(text);
      code.make();
      const count = code.getModuleCount();
      let path = "";
      for (let row = 0; row < count; row += 1) for (let col = 0; col < count; col += 1) if (code.isDark(row, col)) path += `M${col} ${row}h1v1h-1z`;
      if (active) setQr({ count, path });
    }).catch(() => {});
    return () => { active = false; };
  }, [text, enabled]);
  return qr;
}

const round = "grid size-9 place-items-center rounded-full border border-white/15 bg-black/45 text-white/80 hover:bg-black/65 hover:text-white";

// Share and QR buttons shown over a public profile.
export default function ProfileShare({ url, name, reportHref }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const qr = useQr(url, open);
  const shown = url.replace(/^https?:\/\//, "");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error("Couldn't copy. Select the address and copy it by hand.");
    }
  };
  const share = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: `${name} on user.pet`, url }); } catch { /* closed by the visitor */ }
      return;
    }
    await copy();
    toast.success("Link copied");
  };
  return (
    <>
      <button type="button" className={round} onClick={share} aria-label="Share this page" data-testid="profile-share"><Share2 className="size-4" aria-hidden="true" /></button>
      <button type="button" className={round} onClick={() => setOpen(true)} aria-label="Show QR code" data-testid="profile-qr"><QrCode className="size-4" aria-hidden="true" /></button>
      {reportHref && <a href={reportHref} target="_blank" rel="noreferrer" className={round} aria-label="Report this page" title="Report this page" data-testid="profile-report"><Flag className="size-4" aria-hidden="true" /></a>}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xs text-center">
          <DialogTitle className="font-display text-xl">Scan to open</DialogTitle>
          <div className="mx-auto grid aspect-square w-full max-w-[14rem] place-items-center rounded-md bg-foreground p-3" data-testid="profile-qr-code">
            {qr ? (
              <svg viewBox={`0 0 ${qr.count} ${qr.count}`} className="size-full" shapeRendering="crispEdges" role="img" aria-label={`QR code for ${shown}`}>
                <path d={qr.path} className="fill-background" />
              </svg>
            ) : (
              <span className="text-xs text-background">Drawing…</span>
            )}
          </div>
          <button type="button" onClick={copy} className="mx-auto inline-flex h-10 max-w-full items-center gap-2 rounded-md border border-line-strong px-3 text-sm text-foreground hover:bg-surface-raised">
            <span className="truncate tabular-nums">{shown}</span>
            {copied ? <Check className="size-4 shrink-0 text-success" aria-hidden="true" /> : <Copy className="size-4 shrink-0 text-faint" aria-hidden="true" />}
          </button>
        </DialogContent>
      </Dialog>
    </>
  );
}
