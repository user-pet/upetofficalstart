import { useState } from 'react';
import { MousePointerClick, Hand, LockKeyhole } from 'lucide-react';
import { useStore } from '../../../lib/store';
import { TEXT_FX } from '../../../lib/catalog';
import { createEntryPassword } from '../../../lib/entryPassword';
import { FxText } from '../../../components/ProfileBits';
import { Field, Panel, inputCls, btnCls, ghostCls } from '../../../components/Controls';
import { PROFILE_FONTS, FONT_GROUPS, loadProfileFonts, profileFontFamily } from '../../../lib/profileFonts';

const MODES = [
  ['button', 'Click to enter', 'A short line visitors click. Starts your music.', MousePointerClick],
  ['anywhere', 'Tap anywhere', 'The whole screen is the button.', Hand],
  ['password', 'Password', 'Visitors type the password you set below.', LockKeyhole],
];
const LINES = ['click to enter', 'tap anywhere', 'enter', 'welcome in', 'press play', 'come in'];
const EFFECT_NAMES = { none: 'None', blurin: 'Split reveal', rgb: 'RGB shift', '3d': 'Sculpted', scramble: 'Decrypt' };

export default function EntryTab() {
  const { user, setProfile, updateProfile } = useStore();
  const p = user.profile;
  const entry = p.entry;
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const set = (key, value) => setProfile(`entry.${key}`, value);
  const hasPassword = Boolean(entry.passwordHash && entry.passwordSalt);
  const family = profileFontFamily(entry.font) || profileFontFamily(p.card.font);

  const savePassword = async (event) => {
    event.preventDefault();
    try {
      const { passwordSalt, passwordHash } = await createEntryPassword(password);
      updateProfile({ 'entry.passwordSalt': passwordSalt, 'entry.passwordHash': passwordHash, 'entry.mode': 'password' });
      setPassword('');
      setMessage('Password set. Visitors now need it to enter.');
    } catch (error) { setMessage(error.message); }
  };

  return <>
    <Panel title="How visitors come in" desc="The entry screen is the first thing anyone sees. It also lets your music start, since browsers only play sound after a click." testid="entry-settings">
      <div className="grid gap-3 sm:grid-cols-3">
        {MODES.map(([mode, label, description, Icon]) => {
          const locked = mode === 'password' && !hasPassword;
          const on = entry.mode === mode;
          return (
            <button key={mode} type="button" data-testid={`entry-mode-${mode}`} disabled={locked} onClick={() => set('mode', mode)} aria-pressed={on}
              className={`flex flex-col items-start gap-2 rounded-lg border p-4 text-left disabled:cursor-not-allowed disabled:opacity-45 ${on ? 'border-primary bg-primary/5' : 'border-line bg-surface hover:border-line-strong'}`}>
              <Icon className={`size-5 ${on ? 'text-primary' : 'text-muted-foreground'}`} aria-hidden="true" />
              <span className="text-sm text-foreground">{label}</span>
              <span className="text-xs leading-4 text-faint">{locked ? 'Set a password first (below).' : description}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-faint">A password hides the page behind the entry screen, but it doesn't make your saved page private.</p>
    </Panel>

    <Panel title="Words" desc="Keep it short. The preview on the right shows the entry screen while you're on this tab." testid="entry-words">
      <div className="grid gap-4">
        <Field label="Headline">
          <input data-testid="entry-title" className={inputCls} maxLength={80} value={entry.title} onChange={(event) => set('title', event.target.value)} />
        </Field>
        <div className="flex flex-wrap gap-2">
          {LINES.map((line) => (
            <button key={line} type="button" onClick={() => set('title', line)} className={`h-8 rounded-md border px-3 text-xs ${entry.title === line ? 'border-primary text-foreground' : 'border-line text-muted-foreground hover:border-line-strong hover:text-foreground'}`}>{line}</button>
          ))}
        </div>
        <Field label="Small line underneath (optional)">
          <input data-testid="entry-subtitle" className={inputCls} maxLength={160} value={entry.subtitle} onChange={(event) => set('subtitle', event.target.value)} placeholder="headphones on" />
        </Field>
        <Field label="Font">
          <select data-testid="entry-font" className={inputCls} value={entry.font || ''} onChange={(e) => { loadProfileFonts([e.target.value]); set('font', e.target.value); }}>
            <option value="">Same as the rest of the page</option>
            {FONT_GROUPS.map((group) => (
              <optgroup key={group} label={group}>
                {PROFILE_FONTS.filter((f) => f.id && f.group === group).map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </optgroup>
            ))}
          </select>
        </Field>
      </div>
    </Panel>

    <Panel title="Headline effect" desc="How the headline moves. Each tile plays its effect on your own words." testid="entry-effects">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4" data-testid="entry-text-effect">
        {TEXT_FX.map((effect) => {
          const on = (entry.textEffect || 'none') === effect;
          return (
            <button key={effect} type="button" onClick={() => set('textEffect', effect)} aria-pressed={on} data-testid={`entry-effect-${effect}`}
              className={`flex min-w-0 flex-col rounded-lg border p-1.5 text-left ${on ? 'border-primary' : 'border-line hover:border-line-strong'}`}>
              <span className="grid h-16 place-items-center overflow-hidden rounded-md px-2 text-center text-base font-bold" style={{ background: p.card.bgColor, color: '#ffffff', fontFamily: family || undefined }}>
                <FxText fx={effect} text={(entry.title || 'click to enter').slice(0, 18)} />
              </span>
              <span className="truncate px-1.5 pb-1 pt-2 text-xs text-foreground">{EFFECT_NAMES[effect] || effect[0].toUpperCase() + effect.slice(1)}</span>
            </button>
          );
        })}
      </div>
    </Panel>

    <Panel title="Password" desc={hasPassword ? 'Set a new password or take it off.' : 'Set a password, then choose Password above.'} testid="entry-password">
      <form onSubmit={savePassword} className="flex flex-wrap gap-2">
        <input data-testid="entry-password-setting" type="password" autoComplete="new-password" minLength={8} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" className={`${inputCls} min-w-48 flex-1`} />
        <button type="submit" className={btnCls}>{hasPassword ? 'Change password' : 'Set password'}</button>
        {hasPassword && <button type="button" className={ghostCls} onClick={() => { updateProfile({ 'entry.passwordSalt': '', 'entry.passwordHash': '', 'entry.mode': 'button' }); setMessage('Password removed.'); }}>Remove</button>}
      </form>
      {message && <p role="status" className="mt-2 text-xs text-muted-foreground">{message}</p>}
    </Panel>
  </>;
}
