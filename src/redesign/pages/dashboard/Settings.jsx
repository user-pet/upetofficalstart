import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { KeyRound, AtSign, ShieldCheck, Plug, Loader2, Crown, Trash2, ArrowRightLeft } from 'lucide-react';
import { useStore } from '../../lib/store';
import { iconUrl } from '../../lib/catalog';
import { PageTitle, Panel, Field, inputCls, btnCls, ghostCls, dangerCls } from '../../components/Controls';
import { auth } from '../../../shared/firebase';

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

const CONNECTIONS = [
  ['spotify', 'Spotify', 'Spotify username', 'Your Spotify profile username'],
  ['tiktok', 'TikTok', 'TikTok username', '@username'],
  ['github', 'GitHub', 'GitHub username', 'Your GitHub username'],
];

function Connections() {
  const { user, setUser, setProfile, updateProfile } = useStore();
  const [values, setValues] = useState({});
  const [discordBusy, setDiscordBusy] = useState(false);
  useEffect(() => {
    const receiveResult = (result) => {
      if (result?.type === 'upet-discord-error') {
        setDiscordBusy(false);
        toast.error(result.error || 'Discord connection failed');
        return;
      }
      if (result?.type !== 'upet-discord-connected' || result.uid !== user.uid || !/^\d{17,20}$/.test(String(result.connection?.id || ''))) return;
      updateProfile({
        'integrations.discord': result.connection,
        'widgets.discord.userId': result.connection.id,
        'widgets.discord.username': result.connection.username,
        'widgets.discord.handle': result.connection.handle,
        'widgets.discord.avatar': result.connection.avatar,
        'widgets.discord.banner': result.connection.banner,
        'widgets.discord.decoration': result.connection.decoration,
        'widgets.discord.guildTag': result.connection.guildTag,
        'widgets.discord.guildBadge': result.connection.guildBadge,
        'widgets.discord.publicFlags': result.connection.publicFlags,
        'widgets.discord.enabled': true,
      });
      setDiscordBusy(false);
      toast.success(`Discord connected as ${result.connection.username}`);
    };
    const receive = (event) => {
      if (event.origin !== window.location.origin || event.data?.uid !== user.uid) return;
      receiveResult(event.data);
    };
    const hash = window.location.hash;
    if (hash.startsWith('#discord-result=')) {
      window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}`);
      try { receiveResult(JSON.parse(decodeURIComponent(hash.slice('#discord-result='.length)))); }
      catch { toast.error('Discord connection could not be completed. Please try again.'); }
    }
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, [updateProfile, user.uid]);
  const connectDiscord = async () => {
    const popup = window.open('', 'upet-discord-connect', 'popup,width=520,height=760');
    setDiscordBusy(true);
    try {
      const token = await auth?.currentUser?.getIdToken();
      if (!token) throw new Error('Sign in again before connecting Discord.');
      const response = await fetch('/api/discord-auth', { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.url) throw new Error(result.error || 'Discord connection could not start.');
      if (popup) popup.location.href = result.url;
      else window.location.href = result.url;
    } catch (error) {
      popup?.close();
      setDiscordBusy(false);
      toast.error(error?.message || 'Discord connection could not start');
    }
  };
  const connect = (id, label) => {
    const value = (values[id] ?? user.connections[id]?.username ?? '').trim();
    if (!value) return toast.error(`Enter your ${label} username first`);
    setUser(`connections.${id}`, { username: value });
    if (id === 'tiktok') updateProfile({ 'widgets.tiktok.username': value, 'widgets.tiktok.enabled': true });
    setValues((current) => ({ ...current, [id]: value }));
    toast.success(`${label} username saved`);
  };
  const disconnect = (id) => {
    const next = { ...user.connections };
    delete next[id];
    setUser('connections', next);
    if (id === 'discord') {
      updateProfile({
        'widgets.discord.userId': '',
        'widgets.discord.username': '',
        'widgets.discord.handle': '',
        'widgets.discord.avatar': '',
        'widgets.discord.banner': '',
        'widgets.discord.decoration': '',
        'widgets.discord.guildTag': '',
        'widgets.discord.guildBadge': '',
        'widgets.discord.publicFlags': 0,
        'widgets.discord.enabled': false,
      });
    }
  };
  return (
    <Panel title={<span className="flex items-center gap-2"><Plug className="h-4 w-4 text-faint" />Connections</span>} desc="Authorize Discord, or type and save the username for another account." testid="settings-connections">
      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex flex-col rounded-lg border bg-background p-4">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-lg bg-surface">{user.connections.discord?.avatar ? <img src={user.connections.discord.avatar} alt="" className="h-full w-full object-cover" /> : <img src={iconUrl('discord', '5865f2')} alt="" className="h-5 w-5" />}</span>
            <div className="min-w-0 flex-1"><div className="text-sm font-semibold">Discord</div>{user.connections.discord ? <div className="truncate text-xs text-success">{user.connections.discord.username} <span className="text-muted-foreground">@{user.connections.discord.handle}</span></div> : <div className="text-xs leading-relaxed text-muted-foreground">Opens Discord so you can authorize your account.</div>}</div>
          </div>
          {user.connections.discord ? <div className="mt-4 flex flex-wrap gap-2"><button type="button" disabled={discordBusy} onClick={connectDiscord} className={`${ghostCls} min-w-0 flex-1`}>{discordBusy && <Loader2 className="h-4 w-4 animate-spin" />}{discordBusy ? 'Opening Discord…' : 'Reconnect Discord'}</button><button type="button" onClick={() => disconnect('discord')} className={`${ghostCls} min-w-0 flex-1`}>Disconnect</button></div> : <button type="button" disabled={discordBusy} onClick={connectDiscord} className={`${ghostCls} mt-4 w-full`}>{discordBusy && <Loader2 className="h-4 w-4 animate-spin" />}{discordBusy ? 'Opening Discord…' : 'Connect Discord'}</button>}
        </div>
        {CONNECTIONS.map(([id, label, fieldLabel, placeholder]) => {
          const connection = user.connections[id];
          const value = values[id] ?? connection?.username ?? '';
          return (
            <form key={id} onSubmit={(event) => { event.preventDefault(); connect(id, label); }} className="flex flex-col rounded-lg border bg-background p-4">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-surface-raised"><img src={iconUrl(id, '38aaff')} alt="" className="h-5 w-5" /></span>
                <div className="min-w-0 flex-1"><div className="text-sm font-semibold">{label}</div><div className={`truncate text-xs ${connection ? 'text-success' : 'text-muted-foreground'}`}>{connection ? `Saved as ${connection.username}` : 'Enter the username shown on your profile'}</div></div>
              </div>
              <label className="mt-4 block">
                <span className="mb-1.5 block text-xs font-semibold text-foreground">{fieldLabel}</span>
                <input data-testid={`connection-${id}-input`} className={`${inputCls} border-line bg-background placeholder:text-muted-foreground/70 focus:border-primary`} placeholder={placeholder} value={value} onChange={(event) => setValues((current) => ({ ...current, [id]: event.target.value }))} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
              </label>
              <div className="mt-3 flex gap-2">
                {connection && <button type="button" onClick={() => disconnect(id)} className={`${ghostCls} flex-1`}>Remove</button>}
                <button type="submit" data-testid={`connection-${id}-save`} className={`${ghostCls} flex-1`}>{connection ? 'Save changes' : `Save ${label}`}</button>
              </div>
            </form>
          );
        })}
      </div>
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

// Founders only: a reset link for someone whose reset email never arrives.
function ResetLinkTool() {
  const [email, setEmail] = useState('');
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);
  const make = async (event) => {
    event.preventDefault();
    setBusy(true);
    setLink('');
    try {
      const token = await auth?.currentUser?.getIdToken();
      if (!token) throw new Error('Sign in with your real account to use this.');
      const response = await fetch('/api/reset-link', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ email }) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'The link could not be made.');
      setLink(data.link);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); toast.success('Link copied'); } catch { toast.error('Select the link and copy it by hand.'); }
  };
  return (
    <Panel title="Help someone back in" desc="For a member whose reset email never arrives. Check it's really them first (for example in a Discord DM), then send them this link. It works once, for one hour, and is logged." testid="settings-reset-link">
      <form onSubmit={make} className="flex flex-wrap items-end gap-2">
        <div className="min-w-56 flex-1"><Field label="Their account email"><input type="email" required className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} data-testid="reset-link-email" /></Field></div>
        <button type="submit" disabled={busy} className={ghostCls} data-testid="reset-link-make">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Make reset link</button>
      </form>
      {link && (
        <div className="mt-4 flex items-center gap-2 rounded-md border border-line bg-surface-sunken p-2">
          <input readOnly value={link} className="min-w-0 flex-1 bg-transparent px-1 text-xs text-muted-foreground outline-hidden" onFocus={(e) => e.target.select()} aria-label="Reset link" />
          <button type="button" onClick={copy} className={ghostCls}>Copy</button>
        </div>
      )}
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
      {showFounderPanel && <ResetLinkTool />}
      <Identity />
      <Password />
      <Connections />
      <ExportPage />
      <DeleteAccount />
    </div>
  );
}
