import { lazy, Suspense, useEffect, useRef, useState } from 'react';
const ScrollReveal = lazy(() => import('./ScrollReveal'));
export default function RevealHeading({ children, className = '' }) {
  const host = useRef(null);
  const [ready,setReady] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => { if(entry.isIntersecting) { setReady(true); observer.disconnect(); } }, {rootMargin:'150px'});
    observer.observe(host.current);
    return () => observer.disconnect();
  },[]);
  const fallback = <h2 className={className}>{children}</h2>;
  return <div ref={host}>{ready ? <Suspense fallback={fallback}><ScrollReveal mode="scrub" splitBy="words" effect="fade" baseOpacity={.18} baseRotation={0} enableBlur={false} stagger={.055} containerClassName={className} textClassName="homepage-reveal-text">{children}</ScrollReveal></Suspense> : fallback}</div>;
}
