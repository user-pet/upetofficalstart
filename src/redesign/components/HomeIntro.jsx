import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useMotionPreference } from './EffectRenderer';
import './HomeIntro.css';
const FluidGlass = lazy(() => import('./FluidGlass'));
export default function HomeIntro() {
  const host = useRef(null);
  const [fontSize, setFontSize] = useState(120);
  const reduced = useMotionPreference();
  useEffect(() => {
    const resize = new ResizeObserver(([entry]) => setFontSize(Math.max(52, Math.min(260, entry.contentRect.width * .17))));
    resize.observe(host.current);
    return () => resize.disconnect();
  }, []);
  useEffect(() => {
    if (reduced || window.scrollY > 10) return;
    let timer;
    let touched = false;
    let animation;
    const cancel = () => { touched = true; clearTimeout(timer); cancelAnimationFrame(animation); };
    const advance = () => {
      if (touched || document.hidden || window.scrollY > 10 || document.querySelector('.staggered-menu-wrapper[data-open]')) return;
      const destination = document.getElementById('home-content');
      if (!destination) return;
      const top = destination.getBoundingClientRect().top + window.scrollY;
      const started = performance.now();
      const frame = now => {
        if (touched) return;
        const t = Math.min(1, (now - started) / 1400);
        const ease = t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t+2,3)/2;
        window.scrollTo({top:top*ease,behavior:'instant'});
        if (t < 1) animation = requestAnimationFrame(frame);
      };
      animation = requestAnimationFrame(frame);
    };
    timer = setTimeout(advance, 5500);
    ['wheel','touchstart','pointerdown','keydown'].forEach(event => window.addEventListener(event,cancel,{passive:true,once:true}));
    return () => { cancel(); ['wheel','touchstart','pointerdown','keydown'].forEach(event => window.removeEventListener(event,cancel)); };
  }, [reduced]);
  return <section ref={host} id="home-intro" className="home-intro" aria-label="Welcome to user.pet" data-testid="home-intro">
    <h1 className="home-intro-wordmark" style={{ fontSize }}>user<span>.</span>pet</h1>
    <div className="home-intro-glass" aria-hidden="true">
      <Suspense fallback={null}><FluidGlass text="user.pet" textColor="#ffffff" accentCharacter="." accentColor="#38bdf8" background="#000000" fontFamily="Space Grotesk, sans-serif" fontWeight={600} fontSize={fontSize} shape="lens" size={220} position={[0.72, 0.38]} refraction={1} dispersion={0.35} interaction={reduced ? 'static' : 'follow'} idle={!reduced} spin={reduced ? 0 : 0.3} morphOnClick={!reduced} intro={!reduced} maxDevicePixelRatio={2} /></Suspense>
    </div>
    <a href="#home-content" className="home-intro-continue">Scroll to explore <span aria-hidden="true">↓</span></a>
  </section>;
}
