import { useEffect, useMemo, useState } from 'react';
import { LAYOUTS } from "../../lib/effectRegistry";
import UndoDelete from "../../components/UndoDelete";
import { useNavigate } from 'react-router-dom';
import { Check, Eye, Loader2, MoreHorizontal, Pencil, Plus, Save, Trash2 } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../../components/ui/dropdown-menu';
import { toast } from 'sonner';
import { PageTitle, btnCls, ghostCls, inputCls } from '../../components/Controls';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { PreviewFrame } from './editor/EditorPreview';
import { defaultProfile, sanitizeRedesignProfile } from '../../lib/profileModel';
import { changeProfilePreset, listProfilePresets } from '../../lib/profilePresets';
import { useStore } from '../../lib/store';

const PresetPreview = ({ profile, tall = false }) => (
  <div className="pointer-events-none relative overflow-hidden rounded-lg bg-surface-sunken">
    <PreviewFrame profile={profile} view="profile" className={tall ? 'h-full min-h-96 w-full' : 'h-72 w-full'} />
    {!tall && <div className="absolute inset-x-0 bottom-0 h-20 from-background/80 to-transparent" />}
  </div>
);

export default function Presets() {
  const { user, saveState, replaceProfile } = useStore();
  const navigate = useNavigate();
  const [data, setData] = useState({ items: [], activePresetId: '', max: 5 });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [name, setName] = useState('');
  const [previewId, setPreviewId] = useState('');
  const [renaming, setRenaming] = useState('');
  const [renameValue, setRenameValue] = useState('');
  const [createNextOpen, setCreateNextOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState('');
  const current = useMemo(() => ({ ...user.profile, audio: { ...user.profile.audio, autoplay: false } }), [user.profile]);

  const load = async () => {
    try { setData(await listProfilePresets()); }
    catch (error) { toast.error(error?.message || 'Profile presets could not be loaded'); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const profiles = useMemo(() => data.items.map((item) => ({ ...item, profile: sanitizeRedesignProfile(item.preview, user.username) })), [data.items, user.username]);
  const selected = profiles.find((item) => item.id === previewId);
  const working = saveState === 'saving';

  const run = async (key, action, values, success) => {
    if (working) {
      toast.message('Finishing your latest profile save…');
      return false;
    }
    setBusy(key);
    try {
      const res = await changeProfilePreset(action, values);
      if (res?.activatedProfile) replaceProfile(res.activatedProfile);
      await load();
      if (success) toast.success(success);
      return true;
    } catch (error) {
      toast.error(error?.message || 'Profile preset could not be changed');
      return false;
    }
    finally { setBusy(''); }
  };

  const create = async (event) => {
    event.preventDefault();
    const value = name.trim();
    if (!value) return toast.error('Give this profile preset a name');
    const saved = await run('create', 'create', { name: value }, 'Profile preset saved');
    if (saved) {
      setName('');
      setCreateNextOpen(true);
    }
  };

  const createNewProfile = async () => {
    setBusy('new-profile');
    try {
      await changeProfilePreset('clearActive');
      replaceProfile(defaultProfile(user.username));
      setCreateNextOpen(false);
      toast.success('New profile started');
      navigate('/dashboard/editor');
    } catch (error) {
      toast.error(error?.message || 'A new profile could not be started');
    } finally { setBusy(''); }
  };

  const rename = async (id) => {
    if (!renameValue.trim()) return toast.error('Give this profile preset a name');
    await run(`rename-${id}`, 'rename', { id, name: renameValue }, 'Preset renamed');
    setRenaming('');
  };

  const full = data.items.length >= data.max;
  return <div data-testid="profile-presets-page" className="ws-page">
    <PageTitle title="Saved looks" sub={`Keep up to ${data.max} versions of your page and switch which one is live in one click.`} />

    <section className="panel mb-6 grid gap-6 p-5 sm:grid-cols-[10rem_minmax(0,1fr)] sm:items-center sm:p-6">
      <div className="pointer-events-none hidden h-[17.3rem] w-40 overflow-hidden rounded-md border border-line sm:block" aria-hidden="true">
        {/* Drawn at a real phone's size (390px), then scaled down to fit. */}
        <div className="origin-top-left" style={{ width: 390, height: 844, transform: 'scale(0.41)' }}><PreviewFrame profile={current} view="profile" className="h-full w-full" /></div>
      </div>
      <div>
        <h2 className="text-lg font-semibold">Save what you have now</h2>
        <p className="mt-1 text-sm text-muted-foreground">Keeps a copy of your current page, so you can try something new and come back to it.</p>
        <form onSubmit={create} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input data-testid="preset-name" className={inputCls} maxLength={40} value={name} onChange={(event) => setName(event.target.value)} placeholder="Name it, e.g. Winter blue" disabled={full} />
          <button data-testid="preset-create" disabled={busy || working || full} className={`${btnCls} shrink-0`}><Plus className="h-4 w-4" />Save look</button>
        </form>
        <p className="mt-2 text-xs tabular-nums text-faint">{full ? `All ${data.max} slots are used. Delete one to save another.` : `${data.items.length} of ${data.max} used`}</p>
      </div>
    </section>

    {loading ? <div className="grid min-h-72 place-items-center"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div> : profiles.length ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {profiles.map((item) => {
        const active = item.id === data.activePresetId;
        return <article key={item.id} data-testid={`preset-${item.id}`} className={`panel overflow-hidden ${active ? 'border-primary/60' : ''}`}>
          <button type="button" onClick={() => setPreviewId(item.id)} className="group relative block w-full text-left" aria-label={`Preview ${item.name}`}>
            <PresetPreview profile={item.profile} />
            {active && <span className="absolute left-3 top-3 rounded-full bg-primary px-2.5 py-0.5 text-xs font-medium text-primary-foreground">Live</span>}
            <span className="absolute bottom-3 right-3 hidden items-center gap-1.5 rounded-md bg-background/90 px-2.5 py-1.5 text-xs text-foreground group-hover:inline-flex"><Eye className="h-3.5 w-3.5" />Preview</span>
          </button>
          <div className="p-4">
            {renaming === item.id ? (
              <form onSubmit={(e) => { e.preventDefault(); rename(item.id); }} className="flex gap-2"><input autoFocus className={inputCls} maxLength={40} value={renameValue} onChange={(event) => setRenameValue(event.target.value)} /><button type="submit" aria-label="Save name" className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground"><Check className="h-4 w-4" /></button></form>
            ) : (
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-base font-semibold text-foreground">{item.name}</h3>
                  <p className="mt-0.5 truncate text-xs text-faint">{item.profile.links.filter((link) => link.kind !== 'section').length} links · {LAYOUTS.find((layout) => layout.id === item.profile.card.layout)?.name || 'Duo'} layout</p>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild><button type="button" aria-label={`More for ${item.name}`} className="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-surface-raised hover:text-foreground"><MoreHorizontal className="h-4 w-4" /></button></DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => { setRenaming(item.id); setRenameValue(item.name); }}><Pencil className="h-4 w-4" />Rename</DropdownMenuItem>
                    <DropdownMenuItem disabled={Boolean(busy) || working} onSelect={() => run(`update-${item.id}`, 'update', { id: item.id }, `${item.name} now matches your current page`)}><Save className="h-4 w-4" />Replace with current page</DropdownMenuItem>
                    <DropdownMenuItem className="text-danger" onSelect={() => setConfirmDelete(item.id)}><Trash2 className="h-4 w-4" />Delete</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            )}
            {confirmDelete === item.id ? (
              <div className="mt-3 flex items-center gap-2 rounded-md border border-danger/40 p-2 pl-3 text-sm">
                <span className="min-w-0 flex-1 truncate text-muted-foreground">Delete {item.name}?</span>
                <button type="button" onClick={() => setConfirmDelete('')} className="h-8 rounded-md px-2 text-muted-foreground hover:text-foreground">Keep</button>
                <UndoDelete testid={`preset-delete-${item.id}`} disabled={Boolean(busy)} onDelete={async () => { await run(`delete-${item.id}`, 'delete', { id: item.id }, 'Look deleted'); setConfirmDelete(''); }} />
              </div>
            ) : (
              <button type="button" disabled={Boolean(busy) || active} onClick={() => run(`activate-${item.id}`, 'activate', { id: item.id }, `${item.name} is now live`)} className={`${active ? ghostCls : btnCls} mt-3 w-full`}>{busy === `activate-${item.id}` ? <Loader2 className="h-4 w-4 animate-spin" /> : active ? <Check className="h-4 w-4" /> : null}{active ? 'Live now' : 'Make this live'}</button>
            )}
          </div>
        </article>;
      })}
    </div> : <div className="panel grid min-h-56 place-items-center border-dashed p-8 text-center"><div><h2 className="text-lg font-semibold">No saved looks yet</h2><p className="mt-1 text-sm text-muted-foreground">Save your current page above, then try something completely different.</p></div></div>}

    <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setPreviewId('')}>
      <DialogContent className="grid h-[calc(100dvh-1rem)] max-h-screen w-[calc(100vw-1rem)] max-w-4xl grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden rounded-lg p-3 sm:h-[92dvh] sm:p-5">
        <DialogHeader className="pr-8 text-left"><DialogTitle className="font-display">{selected?.name || 'Profile preview'}</DialogTitle></DialogHeader>
        <div className="min-h-0 overflow-hidden rounded-lg bg-surface-sunken p-1 sm:p-3">{selected && <PresetPreview profile={selected.profile} tall />}</div>
        {selected && <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs text-muted-foreground">This is how the saved version looks.</span><button type="button" disabled={busy || selected.id === data.activePresetId} onClick={() => run(`activate-${selected.id}`, 'activate', { id: selected.id }, `${selected.name} is now live`)} className={btnCls}>{selected.id === data.activePresetId ? 'Currently live' : 'Use this profile'}</button></div>}
      </DialogContent>
    </Dialog>

    <Dialog open={createNextOpen} onOpenChange={setCreateNextOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader className="text-left"><DialogTitle className="font-display text-xl">Create a new profile?</DialogTitle></DialogHeader>
        <div className="rounded-lg border border-line bg-surface-raised p-4">
          <p className="text-sm leading-relaxed text-muted-foreground">Your profile was saved safely as a preset. You can keep editing it, or start a clean profile and build another look.</p>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <button type="button" onClick={() => setCreateNextOpen(false)} className={ghostCls}>Keep editing</button>
          <button type="button" disabled={busy === 'new-profile'} onClick={createNewProfile} className={btnCls}>{busy === 'new-profile' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}Create new profile</button>
        </div>
      </DialogContent>
    </Dialog>
  </div>;
}
