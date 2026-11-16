import { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, Loader2 } from 'lucide-react';
import { useStore } from '../lib/store';
import { subscribePublicRedesign } from '../lib/firebaseStore';
import { ProfileScene, ProfileCard } from '../components/ProfileCard';
import EntryGate from '../components/EntryGate';
import { Logo } from '../components/Logo';

export default function ProfilePage() {
  const { username = '' } = useParams();
  const normalized = username.toLowerCase();
  const { db, recordView } = useStore();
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

  useEffect(() => {
    if (!profile) return undefined;
    const locked = !entered && profile.entry?.mode === 'password' && Boolean(profile.entry?.passwordHash && profile.entry?.passwordSalt);
    const title = locked
      ? `@${profile.username} · user.pet`
      : `${profile.displayName || profile.username} (@${profile.username}) · user.pet`;
    const desc = locked
      ? `Protected profile for @${profile.username} on user.pet.`
      : (profile.bio || `Check out ${profile.displayName || `@${profile.username}`}'s links, music, and profile on user.pet.`);
    document.title = title;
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
    setMeta('name', 'theme-color', profile.card?.accent || '#07111f');
    return undefined;
  }, [profile, entered]);

  const cursorSrc = profile?.media.cursor?.src;

  if (loading) return <div className="grid min-h-screen place-items-center"><Loader2 className="size-5 animate-spin text-faint" aria-label="Loading" /></div>;
  if (!profile) return (
    <div className="grid min-h-screen place-items-center px-6 text-center" data-testid="profile-not-found">
      <div>
        <p className="label">Nobody here yet</p>
        <h1 className="mt-4 break-all font-display text-5xl"><span className="text-faint">user.pet/</span>{username}</h1>
        <p className="mt-4 text-lg text-muted-foreground">This name is free. It could be yours.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/login?mode=signup" className="inline-flex h-11 items-center rounded-md bg-primary px-5 text-base font-medium text-primary-foreground hover:bg-primary/90">Make yours</Link>
          <Link to="/" className="inline-flex h-11 items-center rounded-md border border-line-strong px-5 text-base text-foreground hover:bg-surface-raised">Go home</Link>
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

  return (
    <div className={`fixed inset-x-0 top-0 z-0 h-[100dvh] ${cursorSrc ? 'upet-custom-cursor' : ''}`} data-testid="profile-page" onMouseMove={onMove} onMouseLeave={() => setTilt({ x: 0, y: 0 })} style={cursorSrc ? { '--upet-custom-cursor': `url("${cursorSrc.replace(/["'()\\\r\n]/g, '')}") 16 16, auto` } : undefined}>
      {entered && profile.card.layout === 'slideshow' ? <ProfileScene p={profile} fitDesktop className="h-full w-full" /> : <ProfileScene p={sceneProfile} scrollable={entered} fitDesktop={entered} className="h-full w-full">
        {!entered ? (
          <EntryGate key={normalized} entry={profile.entry} reducedMotion={profile.effects.reducedMotion} speed={profile.effects.speed} accent={profile.card.accent} onEnter={() => setEntered(true)} />
        ) : (
          <motion.div initial={{ opacity: 0, y: 30, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.6 }} className="w-full" style={{ perspective: 1000 }}>
            <div style={{ transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`, transition: 'transform .15s ease-out' }}>
              <ProfileCard p={profile} />
            </div>
          </motion.div>
        )}
      </ProfileScene>}
      <div className="absolute bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 z-20 flex items-center gap-1.5 text-xs text-white/60"><Eye className="h-3.5 w-3.5" />{views ?? db.users[normalized]?.profile.views ?? 0}</div>
      <Link to="/" className="absolute bottom-[max(.75rem,env(safe-area-inset-bottom))] right-4 z-20 text-white/70"><Logo className="scale-75" /></Link>
    </div>
  );
}
