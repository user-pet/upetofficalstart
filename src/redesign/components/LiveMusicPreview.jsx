import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { getFeaturedProfile } from '../lib/featuredProfiles';
import useSectionActivity from '../hooks/useSectionActivity';
import './LiveMusicPreview.css';

const AudioBar = lazy(() => import('./ProfileCard').then(module => ({ default: module.AudioBar })));

export default function LiveMusicPreview() {
  const host = useRef(null);
  const active = useSectionActivity(host);
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!active || profile || error) return;
    let mounted = true;
    getFeaturedProfile('meow').then(value => {
      if (mounted) setProfile(value);
    }).catch(() => { if (mounted) setError(true); });
    return () => { mounted = false; };
  }, [active, profile, error, attempt]);
  const available = profile?.audio?.src || profile?.audio?.embedUrl;
  return <div ref={host} className="live-music-preview" data-testid="live-music-preview" data-active={active}>
    {error ? <div className="live-music-status" role="status"><p>Meow’s player couldn’t load.</p><button type="button" onClick={() => { setError(false); setAttempt(value => value + 1); }}>Try again</button><Link to="/meow">Open her profile ↗</Link></div>
      : profile && !available ? <div className="live-music-status" role="status"><p>Meow hasn’t shared a track right now.</p><Link to="/meow">Visit her profile ↗</Link></div>
      : active && available ? <Suspense fallback={<div className="live-music-status" role="status">Opening meow’s player…</div>}><AudioBar audio={profile.audio} accent={profile.card.accent} showcase /></Suspense>
      : <div className="live-music-status" role="status">{profile ? 'Meow’s player pauses while you explore.' : 'Opening meow’s player…'}</div>}
  </div>;
}
