import { useEffect, useState } from "react";
import { ArrowUpRight, Check, CircleAlert, Copy, Loader2 } from "lucide-react";
import { useStore } from "../../lib/store";
import { copyText } from "../../lib/links";
import { iconUrl } from "../../lib/catalog";
import { PageTitle, Panel, Field, ToggleRow, inputCls, btnCls, ghostCls } from "../../components/Controls";
import { auth } from "../../../shared/firebase.js";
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

// The hyphen version of a name that can't be an address (x_x → x-x).
const suggest = (name) => String(name).replace(/[._]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 20);

async function addressApi(method, body) {
  const token = await auth?.currentUser?.getIdToken?.();
  if (!token) throw new Error("Sign in to change your address.");
  const response = await fetch(method === "GET" ? "/api/subdomain?mine=1" : "/api/subdomain", {
    method,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "Couldn't update your address. Try again.");
  return result;
}

// Names with dots or underscores: turn on a hyphen version of the name.
function AliasPicker({ username, alias, onChange }) {
  const [text, setText] = useState(suggest(username));
  const [state, setState] = useState({ busy: true, error: "" });
  useEffect(() => {
    let active = true;
    addressApi("GET")
      .then((result) => { if (!active) return; onChange(result.alias || ""); if (result.suggestion) setText(result.suggestion); setState({ busy: false, error: "" }); })
      .catch((error) => active && setState({ busy: false, error: error.message }));
    return () => { active = false; };
  }, [onChange]);
  const run = async (method) => {
    setState({ busy: true, error: "" });
    try {
      const result = await addressApi(method, method === "POST" ? { alias: text.trim().toLowerCase() } : undefined);
      onChange(result.alias || "");
      setState({ busy: false, error: "" });
    } catch (error) {
      setState({ busy: false, error: error.message });
    }
  };
  if (alias) {
    return (
      <>
        <AddressRow label="Your own address" address={`${alias}.user.pet`} testid="domain-own" />
        <button type="button" className="mt-2 text-sm text-faint hover:text-danger" onClick={() => run("DELETE")} disabled={state.busy} data-testid="domain-alias-off">Turn this address off</button>
        {state.error && <p className="mt-2 text-sm text-danger" role="alert">{state.error}</p>}
      </>
    );
  }
  return (
    <div className="space-y-3 py-3" data-testid="domain-alias">
      <p className="text-sm text-muted-foreground">Names with dots or underscores can't be a web address as they are, so pick one with hyphens instead.</p>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex min-w-0 flex-1 items-center rounded-md border border-line bg-surface-raised pr-3 focus-within:border-primary">
          <input data-testid="domain-alias-input" className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-sm text-foreground outline-hidden" value={text} onChange={(e) => setText(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} maxLength={20} aria-label="Your own address" spellCheck={false} />
          <span className="text-sm text-faint">.user.pet</span>
        </div>
        <button type="button" className={btnCls} onClick={() => run("POST")} disabled={state.busy || text.length < 3} data-testid="domain-alias-on">{state.busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : null}Turn it on</button>
      </div>
      {state.error && <p className="text-sm text-danger" role="alert">{state.error}</p>}
    </div>
  );
}

export function DomainPage() {
  const { user, setProfile } = useStore();
  const username = user.profile.username || user.username;
  const own = ownAddress(username);
  const on = user.profile.domain?.subdomain !== false;
  const [alias, setAlias] = useState("");
  const address = own ? (on ? own : "") : alias ? `${alias}.user.pet` : "";
  return (
    <div className="ws-page" data-testid="domain-page">
      <PageTitle title="Your domain" sub="Where your page lives, and showing it on your Discord profile." />
      <div className="editor-sections">
        <Panel title="Your addresses" desc="Both open your page." testid="domain-addresses">
          <AddressRow label="Main address" address={`user.pet/${username}`} testid="domain-main" />
          {own ? (
            <>
              {on && <AddressRow label="Your own address" address={own} testid="domain-own" />}
              <ToggleRow testid="domain-own-toggle" label={`Use ${own}`} hint={on ? "Your page opens at this address too." : "Off: this address sends visitors to user.pet/" + username + ". Save to apply."} checked={on} onChange={(value) => setProfile("domain.subdomain", value)} />
            </>
          ) : (
            <AliasPicker username={username} alias={alias} onChange={setAlias} />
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
