import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { getFeaturedProfile } from '../lib/featuredProfiles';
const ProfileScene = lazy(() => import('./ProfileCard').then(module => ({default: module.ProfileScene})));

// A featured page on the home page. A saved snapshot shows first; once the
// card scrolls into view the real page loads over it. If that fails, the
// snapshot simply stays, so the home page never shows an error box.
export default function LiveProfilePreview({ username, className = '' }) {
  const host = useRef(null);
  const [visible, setVisible] = useState(false);
  const [profile, setProfile] = useState(null);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {threshold: .05});
    observer.observe(host.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!visible || profile) return;
    let active = true;
    getFeaturedProfile(username).then(value => { if (active) setProfile(value); }).catch(() => {});
    return () => { active = false; };
  }, [username, visible, profile]);
  const display = useMemo(() => profile && ({...profile, card: {...profile.card, scrollMode:'fit'}, audio: {...profile.audio, autoplay:false}}), [profile]);
  const live = Boolean(visible && display);
  return <div ref={host} className={className} data-live-profile={username} style={{position:'relative',width:'100%',height:'100%',overflow:'hidden',isolation:'isolate'}}>
    <img src={`/homepage/${username}-profile.jpg`} width="1000" height="1200" alt={`Preview of ${username}'s page`} loading="lazy" style={{width:'100%',height:'100%',objectFit:'cover'}} />
    {live && <div style={{position:'absolute',inset:0}}><Suspense fallback={null}><ProfileScene p={display} scrollable fitPreview className="h-full w-full" /></Suspense></div>}
    {live && <span className="pointer-events-none absolute bottom-3 right-3 z-30 inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-sunken px-2.5 py-1 text-xs text-muted-foreground"><span className="size-1.5 rounded-full bg-success" aria-hidden="true" />Live</span>}
  </div>;
}
