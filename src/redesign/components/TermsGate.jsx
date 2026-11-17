import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useStore } from "../lib/store";
import { acceptTerms, acceptedHere, hasAccepted } from "../lib/terms";
import { CHANGES, SUMMARY, TERMS_UPDATED } from "../../shared/terms.js";

// Signed-in people who haven't accepted the current Terms are asked to, on the
// main site and dashboard. Public profile pages never show this to visitors.
const SITE = /^\/(?:$|dashboard|explore|claim|login)(?:\/|$)/;

export default function TermsGate({ hostProfile = "" }) {
  const { user, logout } = useStore();
  const { pathname } = useLocation();
  const uid = user?.uid || "";
  const [checked, setChecked] = useState(() => (uid && acceptedHere(uid) ? uid : ""));
  const [needed, setNeeded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const onSite = !hostProfile && SITE.test(pathname);

  useEffect(() => {
    if (!uid || checked === uid || !onSite) return undefined;
    let active = true;
    hasAccepted(uid)
      .then((ok) => { if (active) { setChecked(uid); setNeeded(!ok); } })
      .catch(() => { if (active) { setChecked(uid); setNeeded(true); } });
    return () => { active = false; };
  }, [uid, checked, onSite]);

  if (!uid || !needed || !onSite) return null;
  const updated = CHANGES.length > 1;
  const agree = async () => {
    setBusy(true);
    setError("");
    try {
      await acceptTerms(uid);
      setNeeded(false);
    } catch (problem) {
      setError(problem.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-background/80 p-4" role="dialog" aria-modal="true" aria-labelledby="terms-gate-title" data-testid="terms-gate">
      <div className="panel w-full max-w-lg p-6 sm:p-8">
        <p className="text-sm text-faint">{updated ? `Updated ${TERMS_UPDATED}` : "Before you carry on"}</p>
        <h2 id="terms-gate-title" className="mt-2 font-display text-3xl">{updated ? "Our terms have changed" : "Our Terms of Service"}</h2>
        <p className="mt-3 text-sm text-muted-foreground">{updated ? CHANGES[0][1] : "To keep using user.pet, please read and accept our terms. The short version:"}</p>
        <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
          {SUMMARY.map((line) => <li key={line} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />{line}</li>)}
        </ul>
        <p className="mt-4 text-sm"><Link to="/terms" target="_blank" className="text-foreground underline underline-offset-4 hover:text-primary">Read the full Terms of Service</Link> <span className="text-faint">·</span> <Link to="/privacy" target="_blank" className="text-muted-foreground underline underline-offset-4 hover:text-foreground">Privacy</Link></p>
        {error && <p className="mt-3 text-sm text-danger" role="alert">{error}</p>}
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={agree} disabled={busy} data-testid="terms-accept" className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60">
            {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}I agree
          </button>
          <button type="button" onClick={() => logout?.()} className="inline-flex h-11 items-center justify-center rounded-md border border-line-strong px-5 text-sm text-foreground hover:bg-surface-raised">Log out</button>
        </div>
      </div>
    </div>
  );
}
