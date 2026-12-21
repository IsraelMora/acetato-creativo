/** Observe the visible viewport below the sticky header, including after a resize. */
export function observeBelowHeader(callback: IntersectionObserverCallback, threshold: number[]) {
  const header = document.querySelector('header');
  const targets = new Set<Element>();
  let inset = -1;
  let observer: IntersectionObserver;
  const update = () => {
    const height = Math.ceil(header?.getBoundingClientRect().height ?? 0);
    if (height === inset) return;
    inset = height;
    observer?.disconnect();
    observer = new IntersectionObserver(callback, {
      rootMargin: `-${height}px 0px 0px 0px`,
      threshold,
    });
    targets.forEach((target) => observer.observe(target));
  };
  update();
  const resize = new ResizeObserver(update);
  if (header) resize.observe(header);
  return {
    observe(target: Element) {
      targets.add(target);
      observer.observe(target);
    },
    unobserve(target: Element) {
      targets.delete(target);
      observer.unobserve(target);
    },
    disconnect() {
      targets.clear();
      observer.disconnect();
    },
    dispose() {
      resize.disconnect();
      targets.clear();
      observer.disconnect();
    },
  };
}
