import { useEffect, useRef, useState } from 'react';
import WakingFace from "../components/WakingFace";
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, Loader2 } from 'lucide-react';
import { useStore } from '../lib/store';
import { subscribePublicRedesign } from '../lib/firebaseStore';
import { ProfileScene, ProfileCard } from '../components/ProfileCard';
import EntryGate from '../components/EntryGate';
import { Logo } from '../components/Logo';
import ProfileShare from '../components/ProfileShare';
import { PageView, stacksPages } from '../components/ProfilePages';
import { mainSiteUrl, profileFromHost, reportUrl } from '../../shared/profileHost.js';
import { playTabTitle, tabTitleFrames } from '../lib/tabTitle';
import { pointerCss } from '../lib/pointers';
import { DonateButton } from '../components/DonateView';

// `hostUsername` is set when the page is opened as name.user.pet.
export default function ProfilePage({ hostUsername = '' }) {
  const params = useParams();
  const navigate = useNavigate();
  // On x-x.user.pet the address may belong to an account named x_x (an
  // address its owner turned on in Your domain); ask which, once.
  const [aliasOf, setAliasOf] = useState('');
  const [aliasCheck, setAliasCheck] = useState(hostUsername ? 'idle' : 'done');
  const username = aliasOf || hostUsername || params.username || '';
  const pageSlug = (params.page || '').toLowerCase();
  const normalized = username.toLowerCase();
  const { db, recordView, recordClick } = useStore();
  const [profile, setProfile] = useState(() => db.users[normalized]?.profile || null);
  const [views, setViews] = useState(null);
  const [loading, setLoading] = useState(true);
  const [entered, setEntered] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const viewRecorded = useRef('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setEntered(false);
    setViews(null);
    let viewsLoaded = false;
    const loadViews = async () => {
      if (viewsLoaded) return;
      viewsLoaded = true;
      try {
        const response = await fetch(`/api/profile-views?username=${encodeURIComponent(normalized)}`);
        const result = await response.json();
        if (active && response.ok) setViews(Number(result.views) || 0);
      } catch { /* The profile remains usable if its counter cannot load. */ }
    };
    const unsubscribe = subscribePublicRedesign(normalized, (result) => {
      setProfile(result);
      setLoading(false);
      if (result && viewRecorded.current !== normalized) {
        viewRecorded.current = normalized;
        Promise.resolve(recordView(normalized)).finally(loadViews);
      }
    }, () => {
      setProfile(null);
      setLoading(false);
    });
    return () => { active = false; unsubscribe(); };
  }, [normalized, recordView]);

  // Share settings: tab titles, tab icon and search listing. A locked page
  // keeps the plain title and icon until it's opened.
  const locked = Boolean(profile) && !entered && profile.entry?.mode === 'password' && Boolean(profile.entry?.passwordHash && profile.entry?.passwordSalt);
  const share = profile?.share || {};
  const ownTitles = !locked && (share.tabTitles || []).length > 0;
  const titleKey = ownTitles ? JSON.stringify([share.tabTitles, share.tabEffect || 'none', share.tabSpeed || 3]) : '';
  useEffect(() => {
    if (!titleKey) return undefined;
    const [titles, effect, seconds] = JSON.parse(titleKey);
    return playTabTitle(tabTitleFrames(titles, effect, seconds), (text) => { document.title = text; });
  }, [titleKey]);
  const avatar = profile?.media?.avatar;
  const iconHref = !profile || locked ? '' : share.tabIcon === 'custom' ? share.tabIconUrl || '' : share.tabIcon === 'avatar' && avatar?.src && avatar.type !== 'video' ? avatar.src : '';
  useEffect(() => {
    const link = iconHref && document.head.querySelector('link[rel="icon"]');
    if (!link) return undefined;
    const before = { href: link.getAttribute('href'), type: link.getAttribute('type') };
    link.setAttribute('href', iconHref);
    link.removeAttribute('type');
    return () => {
      if (before.href) link.setAttribute('href', before.href);
      if (before.type) link.setAttribute('type', before.type);
    };
  }, [iconHref]);
  const unlisted = share.searchable === false;
  useEffect(() => {
    if (!unlisted) return undefined;
    const tag = document.createElement('meta');
    tag.setAttribute('name', 'robots');
    tag.setAttribute('content', 'noindex');
    document.head.appendChild(tag);
    return () => tag.remove();
  }, [unlisted]);

  useEffect(() => {
    if (!profile) return undefined;
    const pageTitle = !locked && profile.pages?.find((item) => item.slug === pageSlug)?.title;
    const title = locked
      ? `@${profile.username} · user.pet`
      : `${pageTitle ? `${pageTitle} · ` : ''}${profile.displayName || profile.username} (@${profile.username}) · user.pet`;
    const desc = locked
      ? `Protected profile for @${profile.username} on user.pet.`
      : (profile.share?.searchDescription || profile.bio || `Check out ${profile.displayName || `@${profile.username}`}'s links, music, and profile on user.pet.`);
    if (!ownTitles) document.title = title;
    const setMeta = (attr, key, content) => {
      let tag = document.head.querySelector(`meta[${attr}="${key}"]`);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute(attr, key);
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', content);
    };
    setMeta('name', 'description', desc);
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', desc);
    setMeta('name', 'theme-color', profile.share?.color || profile.card?.accent || '#07111f');
    return undefined;
  }, [profile, locked, ownTitles, pageSlug]);

  useEffect(() => {
    if (loading || profile || aliasCheck !== 'idle') return undefined;
    let active = true;
    setAliasCheck('checking');
    fetch(`/api/subdomain?name=${encodeURIComponent(hostUsername)}`)
      .then((response) => (response.ok ? response.json() : null))
      .then((result) => {
        if (!active) return;
        if (result?.username && result.username !== normalized) setAliasOf(result.username);
        setAliasCheck('done');
      })
      .catch(() => active && setAliasCheck('done'));
    return () => { active = false; };
  }, [loading, profile, aliasCheck, hostUsername, normalized]);
  // An owner can switch name.user.pet off; visitors go to user.pet/name instead.
  const addressOff = Boolean(hostUsername && profile && profile.domain?.subdomain === false);
  useEffect(() => {
    if (addressOff) window.location.replace(mainSiteUrl(`/${profile.username}`));
  }, [addressOff, profile]);

  // The same pointer as the scene, so the share bar and edges match it.
  const pagePointer = profile ? pointerCss(profile.effects.cursorPreset, profile.effects.cursorColor || profile.card.accent, profile.media.cursor?.src, { size: profile.effects.cursorSize, hotspot: profile.effects.cursorHotspot }) : '';

  if (loading || addressOff || (!profile && aliasCheck !== 'done')) return <div className="grid min-h-screen place-items-center"><Loader2 className="size-5 animate-spin text-faint" aria-label="Loading" /></div>;
  if (!profile) return (
    <div className="grid min-h-screen place-items-center px-6 text-center" data-testid="profile-not-found">
      <div>
        {/* "404", with the face as the zero. */}
        <div className="mx-auto flex items-center justify-center gap-3 sm:gap-5" aria-label="404" role="img" data-testid="not-found-404">
          <span className="font-figure text-[7rem] font-extrabold leading-none text-foreground sm:text-[10rem]" aria-hidden="true">4</span>
          <span className="grid size-[6.5rem] shrink-0 place-items-center rounded-full border-[0.6rem] border-primary sm:size-[9rem] sm:border-[0.8rem]" aria-hidden="true">
            <WakingFace className="w-[3.4rem] text-foreground sm:w-[4.6rem]" />
          </span>
          <span className="font-figure text-[7rem] font-extrabold leading-none text-foreground sm:text-[10rem]" aria-hidden="true">4</span>
        </div>
        <p className="mt-6 text-sm text-faint">Page not found</p>
        <h1 className="mt-3 break-all font-display text-4xl sm:text-5xl"><span className="text-faint">{hostUsername ? '' : 'user.pet/'}</span>{username}{hostUsername ? <span className="text-faint">.user.pet</span> : null}</h1>
        <p className="mt-4 text-lg text-muted-foreground">Nobody's here yet. This name is free, and it could be yours.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a href={mainSiteUrl('/login?mode=signup')} className="inline-flex h-11 items-center rounded-md bg-primary px-5 text-base font-medium text-primary-foreground hover:bg-primary/90">Make yours</a>
          <a href={mainSiteUrl('/')} className="inline-flex h-11 items-center rounded-md border border-line-strong px-5 text-base text-foreground hover:bg-surface-raised">Go home</a>
        </div>
      </div>
    </div>
  );

  const onMove = (event) => {
    if (!profile.card.tilt || window.matchMedia?.('(hover: none)').matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    setTilt({ x: ((event.clientY - rect.top) / rect.height - 0.5) * -8, y: ((event.clientX - rect.left) / rect.width - 0.5) * 8 });
  };

  const passwordLocked = !entered && profile.entry?.mode === 'password' && Boolean(profile.entry?.passwordHash && profile.entry?.passwordSalt);
  const sceneProfile = passwordLocked
    ? {
        ...profile,
        bio: '',
        links: [],
        badges: [],
        shownBadges: [],
        audio: { ...profile.audio, src: '', embedUrl: '', autoplay: false, lyrics: { ...profile.audio?.lyrics, enabled: false, lines: [] } },
        media: {
          ...profile.media,
          avatar: { ...profile.media?.avatar, src: '' },
          banner: { ...profile.media?.banner, src: '' },
          background: { ...profile.media?.background, src: '' },
        },
        widgets: {
          ...profile.widgets,
          discord: { ...profile.widgets?.discord, enabled: false },
          tiktok: { ...profile.widgets?.tiktok, enabled: false },
        },
      }
    : profile;

  const page = entered ? profile.pages?.find((item) => item.slug === pageSlug) : null;
  // Pages under the profile, reached by scrolling: the address follows the
  // section on screen without filling the back button's history.
  const stacked = entered && stacksPages(profile);
  const base = hostUsername ? '' : `/${normalized}`;
  const openPage = (slug) => navigate(`${base}${slug ? `/${slug}` : ''}` || '/', stacked ? { replace: true } : undefined);
  const address = `${window.location.origin}${base}${page ? `/${page.slug}` : ''}`;
  // A chosen entrance replaces the default arrival, so the two never stack.
  const ownEntrance = (profile.card.entrance || 'none') !== 'none';

  return (
    <div className={`fixed inset-x-0 top-0 z-0 h-[100dvh] ${pagePointer ? 'upet-custom-cursor' : ''}`} data-testid="profile-page" onClickCapture={(event) => {
      // Count link clicks for the owner's stats (one per visitor, link and day).
      const link = event.target.closest?.('[data-analytics-feature="Profile links"][data-testid^="profile-link-"]');
      if (link) recordClick(normalized, link.dataset.testid.slice('profile-link-'.length));
    }} onMouseMove={onMove} onMouseLeave={() => setTilt({ x: 0, y: 0 })} style={pagePointer ? { '--upet-custom-cursor': pagePointer } : undefined}>
      {<ProfileScene p={sceneProfile} scrollable={entered} fitDesktop={entered && (stacked || !page)} pageNav={entered} activePage={page ? page.slug : ''} onPageChange={openPage} className="h-full w-full">
        {!entered ? (
          <EntryGate key={normalized} entry={profile.entry} reducedMotion={profile.effects.reducedMotion} speed={profile.effects.speed} accent={profile.card.accent} onEnter={() => setEntered(true)} />
        ) : (
          <>
            {!stacked && page && (
              <motion.div key={page.slug} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="w-full">
                <PageView p={profile} page={page} />
              </motion.div>
            )}
            {/* Stays mounted while a page shows, so the music keeps playing. */}
            <motion.div hidden={!stacked && Boolean(page)} initial={ownEntrance ? false : { opacity: 0, y: 30, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.6 }} className="w-full" style={{ perspective: 1000 }}>
              <div style={{ transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`, transition: 'transform .15s ease-out' }}>
                <ProfileCard p={profile} />
              </div>
            </motion.div>
          </>
        )}
      </ProfileScene>}
      <div className="absolute bottom-[max(.75rem,env(safe-area-inset-bottom))] left-3 z-20 flex items-center gap-2">
        {entered && <ProfileShare url={address} name={profile.displayName || profile.username} reportHref={reportUrl(normalized)} />}
        <span className="flex items-center gap-1.5 pl-1 text-xs text-white/60"><Eye className="h-3.5 w-3.5" />{views ?? db.users[normalized]?.profile.views ?? 0}</span>
      </div>
      {entered && <div className="absolute right-4 top-[max(1rem,env(safe-area-inset-top))] z-20"><DonateButton p={profile} corner /></div>}
      <a href={mainSiteUrl('/')} className="absolute bottom-[max(.75rem,env(safe-area-inset-bottom))] right-4 z-20 text-white/70"><Logo className="scale-75" /></a>
    </div>
  );
}
