import { lazy, Suspense, useEffect, useRef } from 'react';
const AdvancedFadeContent = lazy(() => import('./FadeContentAdvanced'));

// The homepage's simple, one-shot fades need neither a scroll ticker nor GSAP.
function SimpleFade({ as: Component = 'div', children, duration = 1, delay = 0, threshold = .1, initialOpacity = 0, onStart, onComplete, className = '', style, ...props }) {
  const ref = useRef(null);
  const callbacks = useRef({ onStart, onComplete });
  callbacks.current = { onStart, onComplete };
  useEffect(() => {
    const element = ref.current;
    let animation;
    let revealed = false;
    const reveal = () => {
      if (revealed) return;
      revealed = true;
      element.style.visibility = 'visible';
      callbacks.current.onStart?.();
      if (matchMedia('(prefers-reduced-motion: reduce)').matches || !element.animate) {
        callbacks.current.onComplete?.();
        return;
      }
      const milliseconds = value => (value > 10 ? value : value * 1000);
      animation = element.animate([{ opacity: initialOpacity }, { opacity: 1 }], { duration: milliseconds(duration), delay: milliseconds(delay), easing: 'ease-out', fill: 'backwards' });
      animation.onfinish = () => callbacks.current.onComplete?.();
    };
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { reveal(); observer.disconnect(); }
    }, { rootMargin: `0px 0px -${Math.min(40, Math.max(0, threshold * 100))}% 0px` });
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) reveal();
    else observer.observe(element);
    return () => { observer.disconnect(); animation?.cancel(); };
  }, [duration, delay, threshold, initialOpacity]);
  return <Component ref={ref} className={className} style={{ visibility: 'hidden', ...style }} {...props}>{children}</Component>;
}
export default function FadeContent(props) {
  const simple = (!props.effect || props.effect === 'fade') && !props.blur && !props.stagger && !props.scrub && !props.exit && !props.disappearAfter && props.once !== false && !props.container && (!props.trigger || props.trigger === 'scroll') && (!props.ease || props.ease === 'power2.out');
  if (!simple) return <Suspense fallback={<div className={props.className}>{props.children}</div>}><AdvancedFadeContent {...props} /></Suspense>;
  const { effect, once, ...rest } = props;
  return <SimpleFade {...rest} />;
}
