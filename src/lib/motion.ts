import { gsap } from 'gsap';
import { observeBelowHeader } from './visibility';

const revealStyles = {
  rise: {
    from: { y: '1rem', opacity: 0.9 },
    to: { y: 0, opacity: 1, duration: 0.78, clearProps: 'transform,opacity' },
  },
  title: {
    from: { y: '1.45rem', opacity: 0.9 },
    to: { y: 0, opacity: 1, duration: 0.9, clearProps: 'transform,opacity' },
  },
  pop: {
    from: { scale: 0.72, opacity: 0.85 },
    to: {
      scale: 1,
      opacity: 1,
      duration: 0.8,
      ease: 'back.out(1.4)',
      clearProps: 'transform,opacity',
    },
  },
  callout: {
    from: { scale: 0.94, opacity: 0.95 },
    to: { scale: 1, opacity: 1, duration: 0.8, clearProps: 'transform,opacity' },
  },
  line: {
    from: { scaleX: 0.02, transformOrigin: 'left center' },
    to: { scaleX: 1, duration: 0.95, clearProps: 'transform,transformOrigin' },
  },
  panel: {
    from: { scaleY: 0.15, transformOrigin: 'center top' },
    to: { scaleY: 1, duration: 0.8, clearProps: 'transform,transformOrigin' },
  },
} satisfies Record<string, { from: gsap.TweenVars; to: gsap.TweenVars }>;

type RevealStyle = keyof typeof revealStyles;

export function initPageMotion() {
  const media = gsap.matchMedia();
  const completed = new WeakSet<HTMLElement>();

  media.add('(prefers-reduced-motion: no-preference)', (context) => {
    // Only animate elements that are actually visible below the sticky navigation.
    const threshold = 0.12;
    const animations = new Map<HTMLElement, gsap.core.Tween>();
    let active = true;
    const header = document.querySelector('header');
    const isVisible = (target: HTMLElement) => {
      const rect = target.getBoundingClientRect();
      const inset = header?.getBoundingClientRect().bottom ?? 0;
      return (
        rect.bottom > inset &&
        rect.top < window.innerHeight &&
        rect.right > 0 &&
        rect.left < window.innerWidth
      );
    };
    // Keep already running tweens synchronized with the actual viewport during rapid scrolling.
    let visibilityFrame = 0;
    const synchronizeVisibility = () => {
      if (visibilityFrame) return;
      visibilityFrame = requestAnimationFrame(() => {
        visibilityFrame = 0;
        animations.forEach((tween, target) => {
          const paused = !isVisible(target);
          if (tween.paused() !== paused) tween.paused(paused);
        });
      });
    };
    window.addEventListener('scroll', synchronizeVisibility, { passive: true });
    window.addEventListener('resize', synchronizeVisibility);
    const observer = observeBelowHeader(
      (entries) => {
        if (!active) return;
        const groups = new Map<RevealStyle, HTMLElement[]>();
        for (const entry of entries) {
          const target = entry.target as HTMLElement;
          if (completed.has(target)) continue;
          const tween = animations.get(target);
          const visible = entry.isIntersecting && entry.intersectionRatio > 0 && isVisible(target);
          if (!visible) {
            tween?.pause();
            continue;
          }
          if (tween) {
            tween.resume();
            continue;
          }
          if (entry.intersectionRatio < threshold) continue;
          if (target.contains(document.activeElement)) {
            observer.unobserve(target);
            completed.add(target);
            continue;
          }
          const name = target.dataset.motionReveal as RevealStyle;
          const group = groups.get(name) ?? [];
          group.push(target);
          groups.set(name, group);
        }

        context.add(() => {
          for (const [name, targets] of groups) {
            const { from, to } = revealStyles[name];
            targets.forEach((target, index) => {
              const tween = gsap.fromTo(target, from, {
                ease: 'power3.out',
                ...to,
                delay: Math.min(index * 0.095, 0.36),
                overwrite: 'auto',
                onComplete: () => {
                  observer.unobserve(target);
                  completed.add(target);
                  animations.delete(target);
                },
              });
              animations.set(target, tween);
            });
          }
        });
      },
      [0, threshold],
    );

    document.querySelectorAll<HTMLElement>('[data-motion-reveal]').forEach((target) => {
      if (!completed.has(target)) observer.observe(target);
    });

    const finishFocusedMotion = (event: FocusEvent) => {
      const focused = event.target;
      if (!(focused instanceof HTMLElement)) return;
      let target = focused.closest<HTMLElement>('[data-motion-reveal]');
      while (target) {
        observer.unobserve(target);
        animations.get(target)?.progress(1);
        animations.delete(target);
        completed.add(target);
        target = target.parentElement?.closest<HTMLElement>('[data-motion-reveal]') ?? null;
      }
    };
    document.addEventListener('focusin', finishFocusedMotion);

    return () => {
      active = false;
      observer.dispose();
      window.removeEventListener('scroll', synchronizeVisibility);
      window.removeEventListener('resize', synchronizeVisibility);
      cancelAnimationFrame(visibilityFrame);
      animations.forEach((_, target) => completed.add(target));
      animations.clear();
      document.removeEventListener('focusin', finishFocusedMotion);
    };
  });

  // Depth layers follow native scrolling. Compact layouts use fewer layers and smaller travel.
  const addDepth = (context: gsap.Context, compact: boolean) => {
    let active = true;
    void import('gsap/ScrollTrigger').then(({ ScrollTrigger }) => {
      if (!active) return;
      gsap.registerPlugin(ScrollTrigger);
      context.add(() => {
        const selector = compact ? '[data-motion-depth-compact]' : '[data-motion-depth]';
        document.querySelectorAll<HTMLElement>(selector).forEach((layer) => {
          if (!layer.getClientRects().length) return;
          const scene = layer.closest<HTMLElement>('[data-motion-scene]') ?? layer;
          const hero = scene.id === 'inicio';
          const value = compact ? layer.dataset.motionDepthCompact : layer.dataset.motionDepth;
          const footer = value === 'footer';
          const scrollTrigger: ScrollTrigger.Vars = {
            trigger: scene,
            start: hero ? 'top top' : 'top bottom',
            end: footer ? 'clamp(bottom bottom)' : 'bottom top',
            scrub: compact ? 0.35 : 0.55,
          };
          if (footer) {
            // The closing image remains attached to the bottom-right corner at every scale.
            gsap.fromTo(
              layer,
              { scale: compact ? 1.025 : 1.045, transformOrigin: 'right bottom' },
              { scale: 1, ease: 'none', scrollTrigger },
            );
          } else if (value === 'zoom') {
            // The clipped mobile photograph fills the same silhouette throughout the movement.
            gsap.fromTo(
              layer,
              { scale: 1, transformOrigin: 'center' },
              { scale: 1.045, ease: 'none', scrollTrigger },
            );
          } else {
            const travel = Number(value);
            gsap.fromTo(
              layer,
              { yPercent: hero ? 0 : -travel },
              { yPercent: travel, ease: 'none', scrollTrigger },
            );
          }
        });
      });
    });
    return () => {
      active = false;
    };
  };
  media.add('(min-width: 80rem) and (prefers-reduced-motion: no-preference)', (context) =>
    addDepth(context, false),
  );
  media.add('(max-width: 79.999rem) and (prefers-reduced-motion: no-preference)', (context) =>
    addDepth(context, true),
  );
}
