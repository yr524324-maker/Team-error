// Spotlight that follows the pointer across panels (desktop hover only;
// on touch phones this was pure overhead on every scroll/tap).
if (window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) {
  let queued = false;
  document.addEventListener('pointermove', (e) => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      const card = e.target.closest?.('.glass');
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--x', `${e.clientX - r.left}px`);
      card.style.setProperty('--y', `${e.clientY - r.top}px`);
    });
  }, { passive: true });
}
