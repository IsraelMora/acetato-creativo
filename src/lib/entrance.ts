import { observeBelowHeader } from './visibility';

/** Visible-only native entrances for the first screen, independent of the scroll engine. */
export function initNativeEntrances(preference: MediaQueryList) {
  const elements = [...document.querySelectorAll<HTMLElement>('[data-motion-entry]')];
  const threshold = 0.12;
  const completed = new WeakSet<HTMLElement>();
  const observer = observeBelowHeader(
    (entries) => {
      for (const entry of entries) {
        const target = entry.target as HTMLElement;
        const visible = preference.matches && entry.isIntersecting && entry.intersectionRatio > 0;
        target.toggleAttribute('data-motion-visible', visible);
        if (visible && entry.intersectionRatio >= threshold)
          target.setAttribute('data-motion-entered', '');
      }
    },
    [0, threshold],
  );

  for (const element of elements) {
    element.addEventListener('animationend', (event) => {
      // The four colour bars are a sequence; the last bar concludes the native entrance.
      const finalTarget = element.hasAttribute('data-motion-bars')
        ? element.lastElementChild
        : element;
      if (event.target === finalTarget) {
        completed.add(element);
        observer.unobserve(element);
      }
    });
  }

  const reset = () => {
    observer.disconnect();
    for (const element of elements) {
      if (!preference.matches && element.hasAttribute('data-motion-entered'))
        completed.add(element);
      element.removeAttribute('data-motion-entered');
      element.removeAttribute('data-motion-visible');
      if (preference.matches && !completed.has(element)) observer.observe(element);
    }
  };
  preference.addEventListener('change', reset);
  reset();
}
