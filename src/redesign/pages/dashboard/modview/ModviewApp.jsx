import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { AlertTriangle, ArrowUpRight, Ban, Check, ClipboardList, Copy, HandCoins, History, Inbox, KeyRound, Loader2, RefreshCw, Search, ShieldCheck, Ticket, UserCog, Users } from "lucide-react";
import { auth } from "../../../../shared/firebase";
import { useStore } from "../../../lib/store";
import { Avatar, BadgeIcon } from "../../../components/ProfileBits";
import { PageTitle, Field, inputCls, btnCls, ghostCls, dangerCls } from "../../../components/Controls";
import { Tabs, TabsList, TabsTrigger } from "../../../components/ui/tabs";
import { GRANTABLE_BADGES, STAFF_DEPARTMENTS, STAFF_ROLES, may } from "../../../../../server/modviewPolicy.js";
import { BADGES } from "../../../lib/catalog";
import { REFERRAL_BADGES } from "../../../lib/profileGrants";

const SECTIONS = [
  ["overview", "Inbox", Inbox],
  ["reports", "Reports", AlertTriangle],
  ["case", "People", Users],
  ["applications", "Applications", ClipboardList],
  ["access", "Access", KeyRound],
  ["team", "Team", UserCog],
  ["audit", "Activity", History],
  ["donations", "Donations", HandCoins],
];
// Staff-only preview of donations. Not live; loads only when opened.
const DonationsPreview = lazy(() => import("./Donations"));
const ROLE_NAMES = { owner: "Owner", support_admin: "Support admin", moderator: "Moderator", support_agent: "Support agent" };
const words = (value) => String(value || "").replaceAll("_", " ");
const when = (value) => {
  const seconds = value?._seconds ?? value?.seconds;
  return seconds ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(seconds * 1000) : "";
};
const pageFrom = (text) => (String(text || "").match(/user\.pet\/([a-z0-9._-]{3,20})/i) || [])[1]?.toLowerCase() || "";

// Offline (local dev) answers, so the screens can be built without the server.
function sample(section, params) {
  const now = { seconds: Math.floor(Date.now() / 1000) };
  if (section === "overview") return { role: "owner", counts: { openTickets: 2, safetyReports: 1, peopleApplications: 1 }, tickets: [{ id: "t1", reference: "UP-1042", subject: "Can't upload my banner", category: "Profile editor", status: "open", updatedAt: now }, { id: "t2", reference: "UP-1043", subject: "Report: user.pet/spamking", category: "Safety/Abuse", status: "open", updatedAt: now }] };
  if (section === "reports") return { items: [{ id: "t2", reference: "UP-1043", subject: "Report: user.pet/spamking", description: "Page: https://user.pet/spamking\n\nFake giveaway links.", status: "open", updatedAt: now }] };
  if (section === "case") return params.q ? { item: { uid: "u1", username: params.q.replace(/^@/, ""), email: "member@example.com", createdAt: now, page: { displayName: params.q, bio: "Sample page for offline previews.", avatar: "", links: 4 }, restriction: null, badges: ["og"], staff: null, access: { active: true }, history: [{ id: "a1", action: "badges_updated", actorEmail: "founder@example.com", at: now, detail: { badges: ["og"] } }] } } : { item: null };
  if (section === "applications") return { people: [{ id: "u9", username: "helper", email: "helper@example.com", motivation: "I moderate two Discord servers and want to help here.", status: "pending", createdAt: now }] };
  if (section === "access") return { items: [{ email: "member@example.com", role: "member", active: true, updatedAt: now }] };
  if (section === "team") return { items: [{ id: "u1", username: "founder", email: "founder@example.com", role: "owner", department: "operations", jobTitle: "Founder", active: true }] };
  if (section === "audit") return { items: [{ id: "a1", action: "member_access_granted", actorEmail: "founder@example.com", target: "member@example.com", at: now }] };
  return { ok: true };
}

function useModviewApi() {
  const { user } = useStore();
  const offline = !auth?.currentUser || Boolean(user?.isLocalDev);
  const call = useCallback(async (section, params = {}, body) => {
    if (offline) return body ? { ok: true, link: "https://user.pet/auth/action?mode=resetPassword&oobCode=offline-sample" } : sample(section, params);
    const token = await auth.currentUser.getIdToken();
    const query = new URLSearchParams({ section, ...params }).toString();
    const response = await fetch(body ? "/api/modview" : `/api/modview?${query}`, {
      method: body ? "POST" : "GET",
      headers: { Authorization: `Bearer ${token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Modview could not answer.");
    return data;
  }, [offline]);
  return { call, offline };
}

function useSection(call, section, params) {
  const [state, setState] = useState({ loading: true, data: null, error: "" });
  const key = JSON.stringify(params);
  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: "" }));
    try { setState({ loading: false, data: await call(section, JSON.parse(key)), error: "" }); } catch (error) { setState({ loading: false, data: null, error: error.message }); }
  }, [call, section, key]);
  useEffect(() => { load(); }, [load]);
  return { ...state, reload: load };
}

const Empty = ({ children }) => <p className="py-10 text-center text-sm text-muted-foreground">{children}</p>;
const Loading = () => <p className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" />Loading…</p>;
const Failed = ({ error, onRetry }) => <div className="grid place-items-center gap-3 py-10 text-sm text-muted-foreground"><p>{error}</p><button type="button" onClick={onRetry} className={ghostCls}><RefreshCw className="size-4" />Try again</button></div>;
const Status = ({ value }) => {
  const tone = ["resolved", "closed", "approved", "active"].includes(value) ? "text-success" : ["restricted", "rejected"].includes(value) ? "text-danger" : "text-warning";
  return <span className={`text-xs capitalize ${tone}`}>{words(value)}</span>;
};

function InboxSection({ call, go }) {
  const { loading, data, error, reload } = useSection(call, "overview", {});
  if (loading) return <Loading />;
  if (error) return <Failed error={error} onRetry={reload} />;
  const cards = [
    ["Open tickets", data.counts?.openTickets ?? 0, "tickets", Ticket],
    ["Safety reports", data.counts?.safetyReports ?? 0, "reports", AlertTriangle],
    ["Applications", data.counts?.peopleApplications ?? 0, "applications", ClipboardList],
  ];
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        {cards.map(([label, value, target, Icon]) => (
          <button key={label} type="button" onClick={() => go(target)} className="panel flex items-center justify-between p-5 text-left hover:border-line-strong">
            <span><span className="block text-sm text-muted-foreground">{label}</span><span className="mt-1 block font-figure text-4xl text-foreground">{value}</span></span>
            <Icon className="size-5 text-faint" aria-hidden="true" />
          </button>
        ))}
      </div>
      <section className="panel p-5">
        <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">Newest tickets</h2><Link to="/dashboard/modview/tickets" className="text-sm text-muted-foreground hover:text-foreground">All tickets</Link></div>
        {(data.tickets || []).length ? (
          <ul className="mt-3 divide-y divide-line">
            {data.tickets.map((ticket) => (
              <li key={ticket.id}><Link to={`/dashboard/modview/tickets/${ticket.id}`} className="flex items-center gap-3 py-3 hover:text-foreground">
                <span className="w-20 shrink-0 text-xs tabular-nums text-faint">{ticket.reference || ticket.id.slice(0, 6)}</span>
                <span className="min-w-0 flex-1 truncate text-sm text-foreground">{ticket.subject}</span>
                <span className="hidden text-xs text-faint sm:block">{ticket.category}</span>
                <Status value={ticket.status} />
              </Link></li>
            ))}
          </ul>
        ) : <Empty>Nothing waiting. Nice.</Empty>}
      </section>
    </div>
  );
}

function ReportsSection({ call, lookUp }) {
  const { loading, data, error, reload } = useSection(call, "reports", {});
  if (loading) return <Loading />;
  if (error) return <Failed error={error} onRetry={reload} />;
  const items = data.items || [];
  return (
    <section className="panel divide-y divide-line">
      {items.length ? items.map((ticket) => {
        const page = pageFrom(`${ticket.subject} ${ticket.description}`);
        return (
          <div key={ticket.id} className="flex flex-wrap items-center gap-3 p-4">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm text-foreground">{ticket.subject}</p>
              <p className="mt-0.5 text-xs text-faint">{ticket.reference} · {when(ticket.updatedAt)} · <Status value={ticket.status} /></p>
            </div>
            {page && <button type="button" onClick={() => lookUp(page)} className={ghostCls}><Search className="size-4" />Look up @{page}</button>}
            <Link to={`/dashboard/modview/tickets/${ticket.id}`} className={ghostCls}>Open ticket</Link>
          </div>
        );
      }) : <Empty>No open reports.</Empty>}
    </section>
  );
}

function CaseCard({ item, role, call, reload }) {
  const [reason, setReason] = useState("");
  const [badges, setBadges] = useState(item.badges || []);
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState("");
  useEffect(() => { setBadges(item.badges || []); setLink(""); setReason(""); }, [item.uid, item.badges]);
  const run = async (key, body, done) => {
    setBusy(key);
    try { const result = await call(null, {}, body); done?.(result); reload(); } catch (error) { toast.error(error.message); } finally { setBusy(""); }
  };
  const restricted = item.restriction?.status === "restricted";
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <section className="panel p-5" data-testid="modview-case">
        <div className="flex items-start gap-4">
          <Avatar media={{ src: item.page?.avatar || "", type: "image" }} name={item.username || "?"} size={56} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg font-semibold text-foreground">{item.page?.displayName || item.username || "No page yet"}</p>
            <p className="text-sm text-faint">{item.username ? `@${item.username}` : "No username"}{item.email ? ` · ${item.email}` : ""}</p>
            <p className="mt-1 text-xs text-faint">Joined {when(item.createdAt) || "unknown"} · {item.page ? `${item.page.links} links` : "no published page"}</p>
          </div>
          {item.username && <a href={`/${item.username}`} target="_blank" rel="noreferrer" className={ghostCls}>View page <ArrowUpRight className="size-4" /></a>}
        </div>
        {item.page?.bio && <p className="mt-4 text-sm text-muted-foreground">{item.page.bio}</p>}
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm">
          <span className="text-muted-foreground">Page: {restricted ? <span className="text-danger">restricted</span> : <span className="text-success">active</span>}</span>
          <span className="text-muted-foreground">Member access: {item.access ? (item.access.active ? <span className="text-success">yes</span> : <span className="text-danger">removed</span>) : <span className="text-faint">no invite</span>}</span>
          {item.staff && <span className="text-muted-foreground">Staff: <span className="text-foreground">{ROLE_NAMES[item.staff.role] || item.staff.role}</span>{item.staff.active ? "" : " (inactive)"}</span>}
        </div>
        {restricted && item.restriction?.reason && <p className="mt-3 rounded-md border border-danger/30 bg-danger/10 p-3 text-sm text-danger">Restricted: {item.restriction.reason}</p>}

        {may(role, "accountSet") && item.username && (
          <div className="mt-5 border-t border-line pt-5">
            <h3 className="text-sm font-semibold">{restricted ? "Restore this page" : "Restrict this page"}</h3>
            <p className="mt-1 text-xs text-faint">{restricted ? "The page comes back and shows in Explore again." : "Hides the page from Explore and marks the account. Give a reason staff can read later."}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {!restricted && <input className={`${inputCls} min-w-56 flex-1`} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (at least 10 characters)" />}
              <button type="button" disabled={busy === "status" || (!restricted && reason.trim().length < 10)} onClick={() => run("status", { action: "accountSet", username: item.username, status: restricted ? "active" : "restricted", reason }, () => toast.success(restricted ? "Page restored" : "Page restricted"))} className={restricted ? ghostCls : dangerCls}>
                {busy === "status" ? <Loader2 className="size-4 animate-spin" /> : restricted ? <Check className="size-4" /> : <Ban className="size-4" />}{restricted ? "Restore" : "Restrict"}
              </button>
            </div>
          </div>
        )}

        {may(role, "badgeSet") && item.username && (
          <div className="mt-5 border-t border-line pt-5">
            <h3 className="text-sm font-semibold">Badges</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {GRANTABLE_BADGES.map((id) => {
                const on = badges.includes(id);
                return <button key={id} type="button" aria-pressed={on} onClick={() => setBadges((list) => (on ? list.filter((b) => b !== id) : [...(REFERRAL_BADGES.includes(id) ? list.filter((b) => !REFERRAL_BADGES.includes(b)) : list), id]))} className={`inline-flex h-9 items-center gap-2 rounded-md border px-3 text-sm ${on ? "border-primary bg-primary/10 text-foreground" : "border-line text-muted-foreground hover:border-line-strong"}`}><BadgeIcon id={id} size={13} />{BADGES.find((b) => b.id === id)?.label || id}</button>;
              })}
            </div>
            <button type="button" disabled={busy === "badges"} onClick={() => run("badges", { action: "badgeSet", username: item.username, badges }, () => toast.success("Badges saved"))} className={`${ghostCls} mt-3`}>{busy === "badges" && <Loader2 className="size-4 animate-spin" />}Save badges</button>
          </div>
        )}
      </section>

      <div className="space-y-4">
        {(may(role, "resetLink") || may(role, "accessSet")) && item.email && (
          <section className="panel p-5">
            <h3 className="text-sm font-semibold">Account help</h3>
            {may(role, "resetLink") && (
              <>
                <p className="mt-1 text-xs text-faint">Check it's really them first, then send this link yourself. It works once, for an hour, and is logged.</p>
                <button type="button" disabled={busy === "link"} onClick={() => run("link", { action: "resetLink", email: item.email }, (result) => setLink(result.link))} className={`${ghostCls} mt-3`}><KeyRound className="size-4" />Make password reset link</button>
                {link && <div className="mt-3 flex items-center gap-2 rounded-md border border-line bg-surface-sunken p-2"><input readOnly value={link} onFocus={(e) => e.target.select()} className="min-w-0 flex-1 bg-transparent px-1 text-xs text-muted-foreground outline-hidden" aria-label="Reset link" /><button type="button" onClick={() => navigator.clipboard?.writeText(link).then(() => toast.success("Copied"))} className={ghostCls}><Copy className="size-4" /></button></div>}
              </>
            )}
            {may(role, "accessSet") && (
              <button type="button" disabled={busy === "access"} onClick={() => run("access", { action: "accessSet", email: item.email, active: !item.access?.active }, () => toast.success(item.access?.active ? "Member access removed" : "Member access given"))} className={`${item.access?.active ? dangerCls : ghostCls} mt-3 w-full`}>{item.access?.active ? "Remove member access" : "Give member access"}</button>
            )}
          </section>
        )}
        <section className="panel p-5">
          <h3 className="text-sm font-semibold">History</h3>
          {item.history?.length ? (
            <ul className="mt-3 space-y-3">
              {item.history.map((entry) => <li key={entry.id} className="text-sm"><span className="capitalize text-foreground">{words(entry.action)}</span><span className="block text-xs text-faint">{entry.actorEmail || "staff"} · {when(entry.at)}{entry.detail?.reason ? ` · ${entry.detail.reason}` : ""}</span></li>)}
            </ul>
          ) : <p className="mt-2 text-sm text-faint">Nothing on record.</p>}
        </section>
      </div>
    </div>
  );
}

function PeopleSection({ call, role }) {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const [draft, setDraft] = useState(q);
  useEffect(() => setDraft(q), [q]);
  const { loading, data, error, reload } = useSection(call, "case", q ? { q } : {});
  return (
    <div className="space-y-4">
      <form onSubmit={(e) => { e.preventDefault(); setParams({ q: draft.trim().replace(/^@/, "") }); }} className="flex gap-2">
        <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-md border border-line bg-surface-raised px-3">
          <Search className="size-4 shrink-0 text-faint" aria-hidden="true" />
          <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Username or email" aria-label="Find a person" className="min-w-0 flex-1 bg-transparent text-sm outline-hidden" data-testid="modview-search" />
        </label>
        <button type="submit" className={btnCls}>Look up</button>
      </form>
      {!q ? <Empty>Search for someone by their username or email.</Empty> : loading ? <Loading /> : error ? <Failed error={error} onRetry={reload} /> : data?.item ? <CaseCard item={data.item} role={role} call={call} reload={reload} /> : <Empty>No account matches “{q}”.</Empty>}
    </div>
  );
}

function ApplicationsSection({ call }) {
  const { loading, data, error, reload } = useSection(call, "applications", {});
  const [notes, setNotes] = useState({});
  if (loading) return <Loading />;
  if (error) return <Failed error={error} onRetry={reload} />;
  const decide = async (uid, decision) => {
    try { await call(null, {}, { action: "staffDecision", uid, decision, note: notes[uid] || "" }); toast.success(decision === "approve" ? "Approved" : "Rejected"); reload(); } catch (e) { toast.error(e.message); }
  };
  const items = (data.people || []).filter((row) => row.status === "pending");
  return items.length ? (
    <div className="space-y-3">
      {items.map((row) => (
        <section key={row.id} className="panel p-5">
          <p className="text-sm text-foreground">@{row.username || "unknown"} <span className="text-faint">{row.email}</span></p>
          {row.motivation && <p className="mt-2 text-sm text-muted-foreground">{row.motivation}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <input className={`${inputCls} min-w-56 flex-1`} placeholder="Note (needed to reject)" value={notes[row.id] || ""} onChange={(e) => setNotes((n) => ({ ...n, [row.id]: e.target.value }))} />
            <button type="button" onClick={() => decide(row.id, "approve")} className={btnCls}>Approve</button>
            <button type="button" onClick={() => decide(row.id, "reject")} className={dangerCls}>Reject</button>
          </div>
        </section>
      ))}
    </div>
  ) : <Empty>No applications waiting.</Empty>;
}

function AccessSection({ call }) {
  const { loading, data, error, reload } = useSection(call, "access", {});
  const [email, setEmail] = useState("");
  const set = async (address, active) => {
    try { await call(null, {}, { action: "accessSet", email: address, active }); toast.success(active ? `${address} can sign up` : `Access removed for ${address}`); setEmail(""); reload(); } catch (e) { toast.error(e.message); }
  };
  return (
    <div className="space-y-4">
      <form onSubmit={(e) => { e.preventDefault(); set(email.trim().toLowerCase(), true); }} className="panel flex flex-wrap items-end gap-2 p-5">
        <div className="min-w-56 flex-1"><Field label="Invite someone by email"><input type="email" required className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" /></Field></div>
        <button type="submit" className={btnCls}>Give access</button>
      </form>
      {loading ? <Loading /> : error ? <Failed error={error} onRetry={reload} /> : (
        <section className="panel divide-y divide-line">
          {(data.items || []).map((row) => (
            <div key={row.email} className="flex items-center gap-3 p-4">
              <span className="min-w-0 flex-1 truncate text-sm text-foreground">{row.email}</span>
              <Status value={row.active ? "active" : "removed"} />
              <button type="button" onClick={() => set(row.email, !row.active)} className={row.active ? dangerCls : ghostCls}>{row.active ? "Remove" : "Restore"}</button>
            </div>
          ))}
          {!(data.items || []).length && <Empty>No invites yet.</Empty>}
        </section>
      )}
    </div>
  );
}

function TeamSection({ call }) {
  const { loading, data, error, reload } = useSection(call, "team", {});
  const blank = { username: "", email: "", role: "support_agent", department: "support", jobTitle: "", active: true };
  const [form, setForm] = useState(blank);
  const save = async (event) => {
    event.preventDefault();
    try { await call(null, {}, { action: "staffSave", ...form }); toast.success("Team updated"); setForm(blank); reload(); } catch (e) { toast.error(e.message); }
  };
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <section className="panel divide-y divide-line">
        {loading ? <Loading /> : error ? <Failed error={error} onRetry={reload} /> : (data.items || []).map((row) => (
          <div key={row.id} className="flex items-center gap-3 p-4">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm text-foreground">@{row.username || "unknown"} <span className="text-faint">{row.jobTitle}</span></p>
              <p className="text-xs text-faint">{ROLE_NAMES[row.role] || row.role} · {words(row.department)} · {row.active ? "active" : "inactive"}</p>
            </div>
            <button type="button" onClick={() => setForm({ username: row.username || "", email: "", role: row.role, department: row.department || "support", jobTitle: row.jobTitle || "", active: row.active !== false })} className={ghostCls}>Edit</button>
          </div>
        ))}
      </section>
      <form onSubmit={save} className="panel space-y-3 p-5">
        <h2 className="text-sm font-semibold">Add or change a team member</h2>
        <Field label="Username"><input className={inputCls} value={form.username} onChange={set("username")} placeholder="their user.pet name" /></Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Role"><select className={inputCls} value={form.role} onChange={set("role")}>{STAFF_ROLES.map((r) => <option key={r} value={r}>{ROLE_NAMES[r]}</option>)}</select></Field>
          <Field label="Team"><select className={inputCls} value={form.department} onChange={set("department")}>{STAFF_DEPARTMENTS.map((d) => <option key={d} value={d}>{words(d)}</option>)}</select></Field>
        </div>
        <Field label="Job title"><input className={inputCls} value={form.jobTitle} onChange={set("jobTitle")} maxLength={80} /></Field>
        <label className="flex items-center gap-2 text-sm text-muted-foreground"><input type="checkbox" checked={form.active} onChange={set("active")} />Active</label>
        <button type="submit" className={`${btnCls} w-full`}>Save</button>
      </form>
    </div>
  );
}

function ActivitySection({ call }) {
  const { loading, data, error, reload } = useSection(call, "audit", {});
  if (loading) return <Loading />;
  if (error) return <Failed error={error} onRetry={reload} />;
  return (
    <section className="panel divide-y divide-line">
      {(data.items || []).map((entry) => (
        <div key={entry.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 p-4 text-sm">
          <span className="capitalize text-foreground">{words(entry.action)}</span>
          <span className="text-muted-foreground">{entry.target}</span>
          <span className="ml-auto text-xs text-faint">{entry.actorEmail || "staff"} · {when(entry.at)}</span>
        </div>
      ))}
      {!(data.items || []).length && <Empty>No staff actions yet.</Empty>}
    </section>
  );
}

export default function ModviewApp() {
  const { call, offline } = useModviewApi();
  const { section: routeSection } = useParams();
  const navigate = useNavigate();
  const [role, setRole] = useState("");
  const [denied, setDenied] = useState("");
  useEffect(() => {
    call("overview").then((data) => setRole(data.role || "")).catch((error) => setDenied(error.message));
  }, [call]);
  const visible = useMemo(() => SECTIONS.filter(([id]) => role && may(role, id === "case" ? "case" : id)), [role]);
  const section = visible.some(([id]) => id === routeSection) ? routeSection : "overview";
  const go = (id, params = "") => navigate(id === "tickets" ? "/dashboard/modview/tickets" : `/dashboard/modview/${id === "overview" ? "" : id}${params}`);

  if (denied) return <div className="ws-page"><PageTitle title="Modview" /><div className="panel p-8 text-center text-sm text-muted-foreground"><ShieldCheck className="mx-auto mb-3 size-6 text-faint" />{denied}</div></div>;
  if (!role) return <div className="ws-page"><PageTitle title="Modview" /><Loading /></div>;
  return (
    <div className="ws-page" data-testid="modview">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageTitle title="Modview" sub="Reports, people, access and the team, in one place. Everything you change here is logged." />
        <p className="mb-6 text-sm text-muted-foreground">You're <span className="text-foreground">{ROLE_NAMES[role]}</span>{offline ? " · sample data" : ""}</p>
      </div>
      <Tabs value={section} onValueChange={(id) => go(id)}>
        <TabsList aria-label="Modview sections" className="scroll-thin mb-6 max-w-full overflow-x-auto">
          {visible.map(([id, label, Icon]) => <TabsTrigger key={id} value={id} data-testid={`modview-tab-${id}`}><Icon aria-hidden="true" />{label}</TabsTrigger>)}
          <button type="button" onClick={() => go("tickets")} className="inline-flex h-full items-center gap-1.5 rounded-[7px] px-2.5 text-[13px] font-medium text-foreground/70 hover:text-foreground"><Ticket className="size-3.5" aria-hidden="true" />Tickets</button>
        </TabsList>
      </Tabs>
      {section === "overview" && <InboxSection call={call} go={go} />}
      {section === "reports" && <ReportsSection call={call} lookUp={(name) => go("case", `?q=${encodeURIComponent(name)}`)} />}
      {section === "case" && <PeopleSection call={call} role={role} />}
      {section === "applications" && <ApplicationsSection call={call} />}
      {section === "access" && <AccessSection call={call} />}
      {section === "team" && <TeamSection call={call} />}
      {section === "audit" && <ActivitySection call={call} />}
      {section === "donations" && <Suspense fallback={<Loading />}><DonationsPreview role={role} /></Suspense>}
    </div>
  );
}
