import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Maximize2, Monitor, Smartphone, Eye } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '../../../components/ui/dialog';
import { ProfileScene } from '../../../components/ProfileCard';
import EntryGate from '../../../components/EntryGate';
import { Iphone } from '../../../components/ui/iphone';
import { useStore } from '../../../lib/store';
import { usePreviewPage, setPreviewPage } from './previewPage';

const preventPreviewNavigation = (event) => {
  if (event.target.closest('a')) event.preventDefault();
};

// Renders the visitor's real page. Links are inert inside the preview.
export function PreviewFrame({ profile, view, onEnter, className = '', fitDesktop = false, fitPreview = false, activePage, onPageChange }) {
  return (
    <div
      className={`editor-preview-frame relative isolate overflow-hidden ${className}`}
      onClickCapture={preventPreviewNavigation}
      onAuxClickCapture={preventPreviewNavigation}
      data-testid="editor-preview-frame"
    >
      {view === 'entry' ? (
        <ProfileScene p={profile} className="h-full w-full">
          <EntryGate entry={profile.entry} reducedMotion={profile.effects.reducedMotion} speed={profile.effects.speed} accent={profile.card.accent} onEnter={onEnter} />
        </ProfileScene>
      ) : (
        <ProfileScene p={profile} scrollable fitDesktop={fitDesktop} fitPreview={fitPreview} activePage={activePage} onPageChange={onPageChange} className="h-full w-full" />
      )}
    </div>
  );
}

const Segmented = ({ value, onChange, options, label }) => (
  <div className="inline-flex rounded-md border border-line p-0.5" role="group" aria-label={label}>
    {options.map(([id, text, Icon]) => (
      <button
        key={id}
        type="button"
        data-testid={`preview-${label === 'Preview device' ? 'device' : 'view'}-${id}`}
        onClick={() => onChange(id)}
        aria-pressed={value === id}
        aria-label={Icon ? text : undefined}
        className={`inline-flex h-7 items-center gap-1.5 rounded-sm px-2.5 text-xs ${value === id ? 'bg-surface-raised text-foreground' : 'text-faint hover:text-foreground'}`}
      >
        {Icon ? <Icon className="size-4" aria-hidden="true" /> : text}
      </button>
    ))}
  </div>
);

const VIEWS = [['entry', 'Entry'], ['profile', 'Page']];

// The live page inside a phone frame (Magic UI iPhone, on our tokens).
export function Phone({ profile, view, onEnter, className = '', style, activePage, onPageChange }) {
  return (
    <Iphone className={className} style={{ height: 'var(--phone-h, 40rem)', width: 'auto', ...style }} data-testid="editor-phone">
      <PreviewFrame profile={profile} view={view} onEnter={onEnter} activePage={activePage} onPageChange={onPageChange} className="h-full w-full" />
    </Iphone>
  );
}

export default function EditorPreview({ tab }) {
  const { user, unsavedChanges = [] } = useStore();
  const [view, setView] = useState(tab === 'entry' ? 'entry' : 'profile');
  const [expanded, setExpanded] = useState(false);
  const [device, setDevice] = useState(() => (typeof window !== 'undefined' && window.innerWidth < 768 ? 'mobile' : 'desktop'));
  const profile = useMemo(() => ({ ...user.profile, audio: { ...user.profile.audio, autoplay: false } }), [user.profile]);
  useEffect(() => { setView(tab === 'entry' ? 'entry' : 'profile'); }, [tab]);
  const showProfile = () => setView('profile');
  // The page being edited in the Pages tab, or the one picked with the dots.
  const previewPageId = usePreviewPage();
  const activePage = profile.pages?.find((page) => page.id === previewPageId)?.slug || '';
  const onPageChange = (slug) => setPreviewPage(profile.pages?.find((page) => page.slug === slug)?.id || '');
  const pageProps = { activePage, onPageChange };

  return (
    <>
      <aside className="ws-phone-dock" data-testid="editor-preview" aria-label="Live preview">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="label flex items-center gap-2 text-primary"><span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />Live</p>
            <p className="mt-1 truncate text-xs tabular-nums text-muted-foreground">
              {unsavedChanges.length ? `${unsavedChanges.length} unsaved, shown here` : `user.pet/${user.username}`}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <Segmented value={view} onChange={setView} options={VIEWS} label="Preview screen" />
            <button type="button" data-testid="preview-expand" onClick={() => setExpanded(true)} className="grid size-8 place-items-center rounded-md border border-line text-muted-foreground hover:text-foreground" aria-label="Expand preview">
              <Maximize2 className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
        {!expanded && <Phone profile={profile} view={view} onEnter={showProfile} {...pageProps} />}
        {expanded && <div className="grid place-items-center rounded-lg border border-line text-sm text-faint" style={{ height: 'var(--phone-h, 40rem)', aspectRatio: '433 / 882' }}>Open in the larger view</div>}
      </aside>

      {/* Below the wide breakpoint the phone moves into a sheet. */}
      <button
        type="button"
        onClick={() => setExpanded(true)}
        className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-4 z-30 inline-flex h-10 items-center gap-2 rounded-md border border-line-strong bg-surface-raised px-4 text-sm text-foreground xl:hidden"
        aria-label="Open live preview"
      >
        <Eye className="size-4" aria-hidden="true" />
        Preview
      </button>

      <Dialog open={expanded} onOpenChange={setExpanded}>
        <DialogContent className="grid h-[calc(100dvh-1rem)] max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-6xl grid-rows-[auto_minmax(0,1fr)] gap-4 overflow-hidden p-3 sm:h-[94dvh] sm:p-5" data-testid="expanded-editor-preview">
          <div className="flex flex-wrap items-center gap-2 pr-10">
            <DialogTitle className="mr-auto">Live preview</DialogTitle>
            <Segmented value={view} onChange={setView} options={VIEWS} label="Preview screen" />
            <Segmented value={device} onChange={setDevice} options={[['desktop', 'Desktop', Monitor], ['mobile', 'Phone', Smartphone]]} label="Preview device" />
            <a href={`/${user.username}`} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line px-2.5 text-xs text-muted-foreground hover:text-foreground">
              Published page <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </a>
          </div>
          <div className="flex min-h-0 items-center justify-center overflow-hidden rounded-lg bg-surface-sunken p-2 sm:p-4">
            {device === 'mobile'
              ? <Phone profile={profile} view={view} onEnter={showProfile} style={{ height: '100%', maxWidth: '100%' }} {...pageProps} />
              : <PreviewFrame profile={profile} view={view} fitDesktop onEnter={showProfile} {...pageProps} className="h-full w-full rounded-md border border-line" />}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
