/** A cover opens into its game, in place: the ink clears and the recording in colour runs underneath. */
export function startDetail(shelf: HTMLElement) {
  const row = shelf.querySelector<HTMLElement>('.games')!, shut = shelf.querySelector<HTMLElement>('.shut')!, stories = shelf.querySelectorAll<HTMLElement>('.story');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let from: HTMLElement | null = null;

  function show(id = '') {
    row.hidden = !!id; shut.hidden = !id;
    for (const s of stories) {
      const on = s.dataset.game === id, v = s.querySelector('video')!;
      s.hidden = !on; v.controls = still;
      if (on && !still) v.play().catch(() => {}); else v.pause();
    }
    if (shelf.getBoundingClientRect().top < 0) shelf.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
  function back() { if (!from) return; const b = from; from = null; show(); b.focus({ preventScroll: true }); }

  for (const b of row.querySelectorAll<HTMLElement>('.game button')) b.addEventListener('click', () => {
    from = b; const id = b.closest<HTMLElement>('.game')!.dataset.game!; show(id);
    shelf.querySelector<HTMLElement>('.story:not([hidden]) h3')!.focus({ preventScroll: true });
  });
  shut.addEventListener('click', back);
  shelf.addEventListener('keydown', (e) => { if (e.key === 'Escape') back(); });
  new IntersectionObserver((e) => { // the recording rests while nobody can see it
    const v = shelf.querySelector<HTMLVideoElement>('.story:not([hidden]) video'); if (!v || still) return;
    if (e[e.length - 1].isIntersecting) v.play().catch(() => {}); else v.pause();
  }).observe(shelf);
}
