import { useState } from "react";
import { ArrowUpRight, Check, CircleAlert, Copy, Loader2 } from "lucide-react";
import { useStore } from "../../lib/store";
import { copyText } from "../../lib/links";
import { iconUrl } from "../../lib/catalog";
import { PageTitle, Panel, Field, inputCls, ghostCls } from "../../components/Controls";
import { profileFromHost } from "../../../shared/profileHost.js";
import { cleanDiscordCode } from "../../../shared/discordDomain.js";
import ShareTab from "./editor/ShareTab";

// Your addresses, and showing name.user.pet on a Discord profile. Share
// settings have their own page in the same section of the rail.

// name.user.pet works for names without dots or underscores (hostnames can't carry them).
const ownAddress = (username) => (profileFromHost(`${username}.user.pet`) ? `${username}.user.pet` : "");

function AddressRow({ label, address, testid }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    if (await copyText(`https://${address}`)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-line py-3 last:border-b-0" data-testid={testid}>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-faint">{label}</p>
        <p className="truncate text-base text-foreground">{address}</p>
      </div>
      <button type="button" className={ghostCls} onClick={copy} aria-label={`Copy ${address}`}>
        {copied ? <Check className="size-4 text-success" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
        {copied ? "Copied" : "Copy"}
      </button>
      <a className={ghostCls} href={`https://${address}`} target="_blank" rel="noreferrer">Open<ArrowUpRight className="size-4" aria-hidden="true" /></a>
    </div>
  );
}

function DiscordDomain({ address }) {
  const { user, setProfile, unsavedChanges = [] } = useStore();
  const saved = user.profile.domain?.discord || "";
  // What's typed; only a valid code reaches the profile.
  const [text, setText] = useState(saved);
  const [seen, setSeen] = useState(saved);
  if (saved !== seen) {
    setSeen(saved);
    setText(saved);
  }
  const [check, setCheck] = useState({ state: "idle", message: "" });
  const unsaved = unsavedChanges.some((path) => path === "domain" || path.startsWith("domain."));
  const bad = text.trim() && !cleanDiscordCode(text);
  const type = (value) => {
    setText(value);
    setCheck({ state: "idle", message: "" });
    const code = cleanDiscordCode(value);
    if (code || !value.trim()) setProfile("domain.discord", code);
  };
  const run = async () => {
    setCheck({ state: "busy", message: "" });
    try {
      const response = await fetch(`https://${address}/.well-known/discord`, { cache: "no-store" });
      const body = (await response.text()).trim();
      if (response.ok && body === saved) setCheck({ state: "ok", message: `Discord can read your code at ${address}. Press Verify in Discord.` });
      else if (response.status === 404) setCheck({ state: "bad", message: "Your code isn't live yet. Save first, then try again in a minute." });
      else setCheck({ state: "bad", message: response.ok ? "A different code is live. Save your latest one, then try again." : "Couldn't check right now. Try again in a minute." });
    } catch {
      setCheck({ state: "bad", message: "Couldn't reach your address. Check your connection and try again." });
    }
  };
  return (
    <Panel title="Show it on your Discord profile" desc={`Discord can list ${address} on your profile, linking to your page.`} testid="domain-discord">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <ol className="space-y-3 text-sm text-muted-foreground" data-testid="domain-discord-steps">
          {[
            <>In Discord, open <span className="text-foreground">Settings › Connections</span> and choose <span className="text-foreground">Domain</span>.</>,
            <>Type <span className="text-foreground">{address}</span>, then pick the <span className="text-foreground">HTTPS</span> option (not DNS).</>,
            <>Discord shows a code that starts with <span className="font-mono text-foreground">dh=</span>. Paste it here and press <span className="text-foreground">Save</span>.</>,
            <>Back in Discord, press <span className="text-foreground">Verify</span>.</>,
          ].map((step, index) => (
            <li key={index} className="flex gap-3">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-surface-raised text-xs tabular-nums text-foreground">{index + 1}</span>
              <span className="pt-0.5">{step}</span>
            </li>
          ))}
        </ol>
        <div className="space-y-4">
          <Field label="Code from Discord" hint={bad ? undefined : "Only you can set this, and it only works for your own address."}>
            <div className="flex gap-2">
              <span className="grid size-10 shrink-0 place-items-center rounded-md border border-line bg-surface-raised"><img src={iconUrl("discord", "5865f2")} alt="" className="size-5" /></span>
              <input data-testid="domain-discord-code" className={`${inputCls} font-mono`} value={text} onChange={(e) => type(e.target.value)} placeholder="dh=…" spellCheck={false} autoCapitalize="none" autoComplete="off" />
            </div>
          </Field>
          {bad && <p className="text-xs text-danger" role="alert">That isn't a Discord code. It starts with dh= followed by letters and numbers.</p>}
          {saved && (
            <div className="flex flex-wrap items-center gap-3" data-testid="domain-discord-status">
              {unsaved ? (
                <p className="flex items-center gap-2 text-sm text-warning"><span className="size-2 rounded-full bg-warning" aria-hidden="true" />Save to put your code live.</p>
              ) : (
                <>
                  <button type="button" className={ghostCls} onClick={run} disabled={check.state === "busy"} data-testid="domain-discord-check">
                    {check.state === "busy" && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}Check it's live
                  </button>
                  <button type="button" className="text-sm text-faint hover:text-danger" onClick={() => type("")}>Remove code</button>
                </>
              )}
            </div>
          )}
          {check.message && (
            <p className={`flex items-start gap-2 text-sm ${check.state === "ok" ? "text-success" : "text-warning"}`} role="status" data-testid="domain-discord-result">
              {check.state === "ok" ? <Check className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> : <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />}{check.message}
            </p>
          )}
          <p className="text-xs text-faint">Removing the code here stops new checks. Discord keeps a verified domain until you remove it in Discord.</p>
        </div>
      </div>
    </Panel>
  );
}

export function DomainPage() {
  const { user } = useStore();
  const username = user.profile.username || user.username;
  const address = ownAddress(username);
  return (
    <div className="ws-page" data-testid="domain-page">
      <PageTitle title="Your domain" sub="Where your page lives, and showing it on your Discord profile." />
      <div className="editor-sections">
        <Panel title="Your addresses" desc="Both open your page." testid="domain-addresses">
          <AddressRow label="Main address" address={`user.pet/${username}`} testid="domain-main" />
          {address ? (
            <AddressRow label="Your own address" address={address} testid="domain-own" />
          ) : (
            <p className="py-3 text-sm text-muted-foreground" data-testid="domain-own-unavailable">Names with dots or underscores can't have an address of their own, so yours is user.pet/{username}. You can change your name in Settings.</p>
          )}
        </Panel>
        {address && <DiscordDomain address={address} />}
      </div>
    </div>
  );
}

export function SharePage() {
  return (
    <div className="ws-page" data-testid="share-page">
      <PageTitle title="Share settings" sub="How your page looks in browser tabs, in search results, and when someone shares your link." />
      <div className="editor-sections">
        <ShareTab />
      </div>
    </div>
  );
}

export default DomainPage;
