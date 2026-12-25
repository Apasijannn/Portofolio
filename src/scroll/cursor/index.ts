import './cursor.css';

type Point = [x: number, y: number, age: number]; // age: 0 wet, 1 dry
const DRY = 0.75, BLOT = 0.65; // seconds a line and a blot stay wet

/** Wet ink, for a mouse. Touch screens keep what they have; with reduced motion there is an arrow but no line. */
export function startCursor() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  document.body.classList.add('ink-cursor');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, c = document.createElement('canvas'), g = c.getContext('2d')!;
  c.className = 'trail'; c.ariaHidden = 'true'; c.hidden = true; document.body.append(c);

  let x = 0, y = 0, line: Point[] = [], blots: { x: number; y: number; age: number; seed: number }[] = [], raf = 0, last = 0, selecting = false, words: HTMLElement | null = null;

  /* one stroke through the points, as thick as `wide` says from its dry end (0) to its tip (1) */
  function stroke(p: Point[], wide: (t: number) => number) {
    const left: number[][] = [], right: number[][] = [];
    p.forEach((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = wide(i / (p.length - 1)) / 2, u = (b[1] - a[1]) / d * w, v = (b[0] - a[0]) / d * w; left.push([q[0] - u, q[1] + v]); right.unshift([q[0] + u, q[1] - v]); });
    g.beginPath(); g.moveTo(left[0][0], left[0][1]);
    for (const e of [left, right]) { e.forEach((q, i) => { const n = e[i + 1] ?? q; g.quadraticCurveTo(q[0], q[1], (q[0] + n[0]) / 2, (q[1] + n[1]) / 2); }); }
    g.fill();
  }
  function blot(b: (typeof blots)[number]) {
    const r = 12 * (1 - (1 - Math.min(1, b.age * 5)) ** 3); g.globalAlpha = Math.min(1, (1 - b.age) / 0.55); g.beginPath();
    for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, k = r * (1 + 0.13 * Math.sin(a * 3 + b.seed) + 0.09 * Math.sin(a * 7 + b.seed * 2)); g.lineTo(b.x + Math.cos(a) * k, b.y + Math.sin(a) * k); }
    g.fill();
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + b.seed, k = r * (1.45 + 0.6 * ((i * 0.37 + b.seed) % 1)); g.beginPath(); g.arc(b.x + Math.cos(a) * k, b.y + Math.sin(a) * k, 1.2 + (i * 7 + b.seed) % 2.6, 0, 7); g.fill(); }
    g.globalAlpha = 1;
  }

  /* runs only while something is wet */
  function frame(now: number) {
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)), sharp = Math.min(2, devicePixelRatio); last = now;
    line.forEach((p) => { p[2] += dt / DRY; }); line = line.filter((p) => p[2] < 1); blots.forEach((b) => { b.age += dt / BLOT; }); blots = blots.filter((b) => b.age < 1);
    raf = line.length || blots.length ? requestAnimationFrame(frame) : 0; c.hidden = !raf; if (!raf) return;
    /* the canvas is only as large as what is wet: blending the whole window costs a slow laptop its frames */
    const xs = [x, ...line.map((p) => p[0]), ...blots.map((b) => b.x)], ys = [y, ...line.map((p) => p[1]), ...blots.map((b) => b.y)], x0 = Math.floor(Math.min(...xs)) - 32, y0 = Math.floor(Math.min(...ys)) - 32;
    const [w, h] = [Math.max(...xs) + 32 - x0, Math.max(...ys) + 32 - y0].map((v) => Math.ceil(v / 256) * 256), cw = Math.round(w * sharp), ch = Math.round(h * sharp);
    if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; c.style.width = `${w}px`; c.style.height = `${h}px`; }
    c.style.transform = `translate(${x0}px, ${y0}px)`;
    g.setTransform(sharp, 0, 0, sharp, -x0 * sharp, -y0 * sharp); g.clearRect(x0, y0, w, h); g.fillStyle = '#f0ece3';
    if (line.length > 2) {
      const p: Point[] = [...line, [x, y, 0]]; stroke(p, (t) => 9 * t ** 0.8 * (0.8 + 0.2 * Math.sin(t * 9)));
      for (const s of [-1, 1]) stroke(p.map(([a, b, dry]) => [a + s * (6 * dry + 3), b - s * (5 * dry - 3), dry]), (t) => 1.7 * t); // two hairs that part as it dries
    }
    blots.forEach(blot);
  }
  function wake() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  /* text keeps the text cursor, but only on the letters, not at the empty end of a line */
  const range = document.createRange();
  function letters() {
    const node = document.caretPositionFromPoint?.(x, y)?.offsetNode ?? document.caretRangeFromPoint?.(x, y)?.startContainer;
    if (node?.nodeType !== Node.TEXT_NODE) return false;
    range.selectNodeContents(node); return [...range.getClientRects()].some((r) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom);
  }
  function read(el: EventTarget | null) {
    const on = el instanceof HTMLElement && !el.closest('a, button') && letters() ? el : null;
    if (on !== words) { words?.style.removeProperty('cursor'); on?.style.setProperty('cursor', 'text'); words = on; }
  }
  function track(e: PointerEvent) {
    if (e.pointerType === 'touch') return;
    x = e.clientX; y = e.clientY; if (selecting) return;
    read(e.target); if (still) return;
    const p = line[line.length - 1]; if (!p || Math.hypot(p[0] - x, p[1] - y) > 2.5) { line.push([x, y, 0]); wake(); }
  }
  addEventListener('pointermove', track, { passive: true });
  addEventListener('pointerover', track, { passive: true }); // also when the page scrolls under a resting mouse
  document.documentElement.addEventListener('pointerleave', () => { line = []; });
  addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || e.button) return;
    track(e); if (words) selecting = true; else if (!still) { blots.push({ x, y, age: 0, seed: Math.random() * 9 }); wake(); }
  }, { passive: true });
  const up = () => { selecting = false; }; addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('blur', up);
}
