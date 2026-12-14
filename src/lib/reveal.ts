/** Fait apparaître l'élément quand il entre à l'écran. Sans effet si l'utilisateur réduit les animations. */
export function reveal(node: HTMLElement) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  node.classList.add('rv', 'hidden-start');
  const io = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      node.classList.remove('hidden-start');
      io.disconnect();
    },
    { threshold: 0.15 },
  );
  io.observe(node);
  return { destroy: () => io.disconnect() };
}

/** Progression 0 → 1 d'une section pendant qu'on la fait défiler (pour les scènes épinglées). */
export function scrollProgress(node: HTMLElement, start = 0, span = 1) {
  const r = node.getBoundingClientRect();
  const total = r.height - innerHeight * span;
  return Math.min(1, Math.max(0, (-r.top + innerHeight * start) / (total || 1)));
}
