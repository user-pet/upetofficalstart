import { useEffect, useState } from 'react';

// IntersectionObserver cannot detect a later sticky card covering this chapter.
// Check the visible centre on scroll, at most once per animation frame.
export default function useSectionActivity(host) {
  const [active, setActive] = useState(false);
  useEffect(() => {
    let intersects = false;
    let frame = 0;
    const check = () => {
      frame = 0;
      const element = host.current;
      if (!intersects || document.hidden || !element) {
        setActive(false);
        return;
      }
      const bounds = element.getBoundingClientRect();
      const left = Math.max(0, bounds.left);
      const right = Math.min(innerWidth, bounds.right);
      const top = Math.max(90, bounds.top);
      const bottom = Math.min(innerHeight, bounds.bottom);
      const exposed = right > left && bottom > top
        ? document.elementFromPoint((left + right) / 2, (top + bottom) / 2)
        : null;
      const card = element.closest('.scroll-stack-card') || element;
      setActive(Boolean(exposed && card.contains(exposed)));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(check); };
    const observer = new IntersectionObserver(([entry]) => {
      intersects = entry.isIntersecting;
      schedule();
    }, { threshold: [0, .05, .5] });
    observer.observe(host.current);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    document.addEventListener('visibilitychange', schedule);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, [host]);
  return active;
}
