import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { getFeaturedProfile } from '../lib/featuredProfiles';
const ProfileScene = lazy(() => import('./ProfileCard').then(module => ({default: module.ProfileScene})));

export default function LiveProfilePreview({ username, className = '' }) {
  const host = useRef(null);
  const [visible, setVisible] = useState(false);
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {threshold: .05});
    observer.observe(host.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!visible) return;
    let active = true;
    setError('');
    getFeaturedProfile(username).then(value => { if (active) setProfile(value); }).catch(() => { if (active) setError('Live preview unavailable.'); });
    return () => { active = false; };
  }, [username, visible]);
  const display = useMemo(() => profile && ({...profile, card: {...profile.card, scrollMode:'fit'}, audio: {...profile.audio, autoplay:false}}), [profile]);
  return <div ref={host} className={className} data-live-profile={username} style={{position:'relative',width:'100%',height:'100%',overflow:'hidden',isolation:'isolate'}}>
    {!error && <img src={`/homepage/${username}-profile.jpg`} width="1000" height="1200" alt={`Preview of ${username}'s page`} style={{width:'100%',height:'100%',objectFit:'cover'}} />}
    {visible && display && !error && <div style={{position:'absolute',inset:0}}><Suspense fallback={null}><ProfileScene p={display} scrollable fitPreview className="h-full w-full" /></Suspense></div>}
    {error ? <div className="absolute inset-0 grid place-content-center gap-3 bg-surface p-6 text-center text-sm text-foreground"><p role="status">{error}</p><Link to={`/${username}`} className="underline">Visit @{username} ↗</Link></div> : <span className="pointer-events-none absolute bottom-3 right-3 z-30 rounded-full border border-line bg-surface-sunken px-2 py-1 text-xs tracking-widest text-muted-foreground">{display && visible ? 'LIVE PROFILE' : 'PROFILE PREVIEW'}</span>}
  </div>;
}
