import { useEffect, useState } from 'react';
import { useDiscordConnect } from "../../lib/discordConnect";
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { KeyRound, AtSign, ShieldCheck, Plug, Loader2, Crown, Trash2, ArrowRightLeft } from 'lucide-react';
import { useStore } from '../../lib/store';
import { iconUrl } from '../../lib/catalog';
import { PageTitle, Panel, Field, inputCls, btnCls, ghostCls, dangerCls } from '../../components/Controls';

function Password() {
  const { changePassword } = useStore();
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const save = async (event) => {
    event.preventDefault();
    if (form.next.length < 6) return toast.error('New password must be at least 6 characters');
    if (form.next !== form.confirm) return toast.error('Passwords do not match');
    setBusy(true);
    const result = await changePassword(form.current, form.next);
    setBusy(false);
    if (!result.ok) return toast.error(result.error);
    setForm({ current: '', next: '', confirm: '' });
    toast.success('Password updated');
  };
  return (
    <Panel title={<span className="flex items-center gap-2"><KeyRound className="h-4 w-4 text-faint" />Password</span>} testid="settings-password">
      <form onSubmit={save} className="grid gap-3 md:grid-cols-3">
        <Field label="Current password"><input type="password" className={inputCls} value={form.current} onChange={(event) => setForm({ ...form, current: event.target.value })} autoComplete="current-password" /></Field>
        <Field label="New password"><input type="password" className={inputCls} value={form.next} onChange={(event) => setForm({ ...form, next: event.target.value })} autoComplete="new-password" /></Field>
        <Field label="Confirm new password"><input type="password" className={inputCls} value={form.confirm} onChange={(event) => setForm({ ...form, confirm: event.target.value })} autoComplete="new-password" /></Field>
        <div className="md:col-span-3"><button disabled={busy} className={ghostCls}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Update password</button></div>
      </form>
    </Panel>
  );
}

function Identity() {
  const { user, setProfile, renameUser } = useStore();
  const [username, setUsername] = useState(user.username);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  useEffect(() => setUsername(user.username), [user.username]);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  const nextChangeAt = Number(user.usernameChangedAt || 0) + 2 * 60 * 60 * 1000;
  const remaining = Math.max(0, nextChangeAt - now);
  const cooldown = Boolean(user.usernameChangedAt && remaining > 0);
  const cooldownLabel = cooldown ? `${Math.floor(remaining / 3_600_000)}h ${Math.ceil((remaining % 3_600_000) / 60_000)}m` : '';
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    const result = await renameUser(username);
    setBusy(false);
    if (!result.ok) return toast.error(result.error);
    toast.success(`Username changed to @${result.username}`);
  };
  return (
    <Panel title={<span className="flex items-center gap-2"><AtSign className="h-4 w-4 text-faint" />Identity</span>} desc="Your username controls your public user.pet URL. It is separate from your display name and alias." testid="settings-alias">
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Alias / profile subtitle"><input className={inputCls} value={user.profile.alias} onChange={(event) => setProfile('alias', event.target.value)} /></Field>
        <Field label="Login email"><input className={inputCls} value={user.email} disabled /></Field>
      </div>
      <form onSubmit={submit} className="mt-4 rounded-lg border border-line bg-surface-raised p-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <Field label="Username (your user.pet URL)"><div className="flex rounded-lg border bg-background focus-within:border-primary focus-within:ring-2 focus-within:ring-line"><span className="flex items-center border-r px-3 text-xs text-muted-foreground">user.pet/</span><input data-testid="settings-username-input" className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-sm outline-hidden" value={username} disabled={cooldown || busy} onChange={(event) => setUsername(event.target.value.toLowerCase())} autoCapitalize="none" autoCorrect="off" spellCheck={false} /></div></Field>
          <button data-testid="settings-username-save" disabled={cooldown || busy || username.trim().toLowerCase() === user.username} className={`${btnCls} min-h-10 disabled:cursor-not-allowed disabled:opacity-45`}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Change username</button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Use 3–20 letters, numbers, dots, underscores, or hyphens. You can change your username once every 2 hours. Your display name stays unchanged.</p>
        {cooldown && <p className="mt-2 text-xs font-semibold text-warning">Next username change available in {cooldownLabel}.</p>}
      </form>
    </Panel>
  );
}

// Discord is the one real account connection; other accounts are links or widgets.
function Connections() {
  const { connection, busy, connect, disconnect } = useDiscordConnect();
  return (
    <Panel title={<span className="flex items-center gap-2"><Plug className="h-4 w-4 text-faint" />Connections</span>} desc="Accounts that sign in with you. Your Discord card is set up in the editor." testid="settings-connections">
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-surface-sunken p-4">
        <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-lg bg-surface">{connection?.avatar ? <img src={connection.avatar} alt="" className="h-full w-full object-cover" /> : <img src={iconUrl('discord', '5865f2')} alt="" className="h-5 w-5" />}</span>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold">Discord</div>
          {connection ? <div className="truncate text-xs text-success">{connection.username} <span className="text-muted-foreground">@{connection.handle}</span></div> : <div className="text-xs leading-relaxed text-muted-foreground">A Discord window opens so you can approve it.</div>}
        </div>
        {connection ? (
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy} onClick={connect} className={ghostCls}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}{busy ? 'Waiting for Discord…' : 'Refresh'}</button>
            <button type="button" onClick={disconnect} className={ghostCls}>Disconnect</button>
          </div>
        ) : (
          <button type="button" disabled={busy} onClick={connect} className={ghostCls} data-testid="settings-discord-connect">{busy && <Loader2 className="h-4 w-4 animate-spin" />}{busy ? 'Waiting for Discord…' : 'Connect Discord'}</button>
        )}
      </div>
      <p className="mt-3 text-sm text-muted-foreground">Instagram, TikTok, Spotify and the rest go on your page as <Link to="/dashboard/editor?tab=links" className="underline underline-offset-2 hover:text-foreground">links</Link> or <Link to="/dashboard/editor?tab=widgets" className="underline underline-offset-2 hover:text-foreground">widgets</Link>.</p>
    </Panel>
  );
}

function FounderAndAccount() {
  const { user, grantFounder } = useStore();

  const handleGrantFounder = () => {
    const result = grantFounder?.();
    if (result?.ok) toast.success(`Founder badges refreshed for @${user.username}`);
    else toast.error(result?.error || 'Only founders can do this.');
  };

  return (
    <Panel
      title={<span className="flex items-center gap-2"><Crown className="h-4 w-4 text-faint" />Founder access</span>}
      desc="Refresh the founder badges on your page."
      testid="settings-founder"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-surface-raised p-4">
        <div>
          <div className="text-sm font-bold">Current role: <span className="capitalize text-foreground">{user.role || "member"}</span></div>
          <div className="text-xs text-muted-foreground">Signed in as <span className="font-semibold text-foreground">@{user.username}</span> ({user.email})</div>
        </div>
        <button
          type="button"
          data-testid="grant-founder-button"
          onClick={handleGrantFounder}
          className={btnCls}
        >
          <Crown className="h-4 w-4" />
          Refresh founder badges
        </button>
      </div>
    </Panel>
  );
}

// A copy of everything on the page, as a file the owner keeps.
function ExportPage() {
  const { user } = useStore();
  const download = () => {
    const { views, viewHistory, ...page } = user.profile;
    const data = { exportedAt: new Date().toISOString(), site: 'user.pet', username: user.username, page };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `user.pet-${user.username}-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <Panel title="Download your page" desc="Everything on your page in one file: text, links, tiles, pages and every setting. Pictures are kept as links." testid="settings-export">
      <button type="button" className={ghostCls} onClick={download} data-testid="settings-export-button">Download .json</button>
    </Panel>
  );
}

function DeleteAccount() {
  const { user, deleteUser } = useStore();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleDelete = async () => {
    const deletedHandle = user.username;
    setBusy(true);
    const result = await deleteUser(deletedHandle);
    setBusy(false);
    if (!result?.ok) {
      toast.error(result?.error || 'Could not delete account.');
      return;
    }
    toast.success(`Account @${deletedHandle} deleted`);
    navigate('/login', { replace: true });
  };

  return (
    <Panel
      title={<span className="flex items-center gap-2 text-danger"><Trash2 className="h-4 w-4" />Delete account</span>}
      desc="Permanently delete this account and remove its local profile and session."
      testid="settings-delete-account"
    >
      {!confirming ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            Deleting <span className="font-semibold text-foreground">@{user.username}</span> will remove the account and sign you out immediately.
          </p>
          <button
            type="button"
            data-testid="delete-account-button"
            onClick={() => setConfirming(true)}
            className={dangerCls}
          >
            <Trash2 className="h-4 w-4" />
            Delete account
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger/40 bg-danger/10 p-4">
          <div className="text-xs text-danger">
            Are you sure you want to delete <span className="font-bold">@{user.username}</span>?
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="cancel-delete-account-button"
              disabled={busy}
              onClick={() => setConfirming(false)}
              className={ghostCls}
            >
              Cancel
            </button>
            <button
              type="button"
              data-testid="confirm-delete-account-button"
              disabled={busy}
              onClick={handleDelete}
              className={dangerCls}
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              Confirm delete @{user.username}
            </button>
          </div>
        </div>
      )}
    </Panel>
  );
}

export default function Settings() {
  const { user } = useStore();
  const showFounderPanel = user?.role === 'founder';
  return (
    <div className="space-y-4" data-testid="settings-page">
      <PageTitle title="Settings" sub="Security, identity and connected accounts." />
      {showFounderPanel && <FounderAndAccount />}
      <Identity />
      <Password />
      <Connections />
      <ExportPage />
      <DeleteAccount />
    </div>
  );
}
