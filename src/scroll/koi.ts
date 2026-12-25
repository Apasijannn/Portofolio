/* Two koi live in the whole page. Each is one straight painting, drawn as thin slices along a body that trails behind its head.
   They roam where there is nothing to read, sink under words and covers, circle the mouse, and eat what a click drops into the water. */
type Point = [number, number];
type Box = { x: number; y: number; w: number; h: number };
const { PI, sin, cos, min, max, hypot, atan2, abs, floor, random } = Math, NODES = 26, SLICES = 96;
const clamp = (v: number, a: number, b: number) => max(a, min(b, v)), wrap = (a: number) => a - 2 * PI * Math.round(a / (2 * PI));
const WORDS = 'h1, h2, h3, h4, .who p:not(.who__go), .panel, .soft, .story p, .cols li, .game button, .shut, .mail, .links, .says', COVERS = '.game > img, .story__film';
const RING = '<svg viewBox="0 0 100 100"><path d="M50 6C76 5 95 25 94 51C93 76 74 95 49 94C24 93 5 74 6 49C7 28 20 12 38 8" fill="none" stroke="#918c80" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="96 5 60 9 70 4 30 12"/></svg>';

export function startKoi(page: HTMLElement, water: HTMLElement, pictures: string[]) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  water.innerHTML = `${RING.repeat(10)}${'<i></i>'.repeat(8)}${pictures.map(() => '<canvas></canvas>').join('')}`;
  const rings = [...water.querySelectorAll('svg')], bait = [...water.querySelectorAll('i')].map((e) => ({ e, on: false, x: 0, y: 0 }));
  const koi = [...water.querySelectorAll('canvas')].map((c, i) => { const pic = new Image(); pic.src = pictures[i]; return { c, i, g: c.getContext('2d')!, pic, node: [] as Point[], a: 0, v: 40, w: 0, beat: i * 2, deep: 1, long: 300, box: 0, way: i ? -1 : 1, goal: null as Point | null, left: 0 }; });
  type Koi = (typeof koi)[number];
  let W = 0, H = 0, top = 0, high = 0, small = false, text: Box[] = [], kuro: Box[] = [], covers: { e: HTMLElement; r: Box }[] = [], mouse: { x: number; y: number; t: number } | null = null, time = 0, turn = 0, last = 0, ring = 0, bites = 0;

  function measure() {
    const p = page.getBoundingClientRect(), wide = W; W = page.offsetWidth; H = page.offsetHeight; small = W < 760; top = -p.top; high = innerHeight;
    const box = (e: Element | Range): Box => { const r = e.getBoundingClientRect(); return { x: r.left - p.left, y: r.top - p.top, w: r.width, h: r.height }; };
    text = [...page.querySelectorAll(WORDS)].map((e) => { const r = document.createRange(); r.selectNodeContents(e); return box(r); }).filter((r) => r.w); // what is hidden has no size
    covers = [...page.querySelectorAll<HTMLElement>(COVERS)].map((e) => ({ e, r: box(e) })).filter((o) => o.r.w);
    kuro = [...page.querySelectorAll('.kuro')].map(box).map((r) => ({ x: r.x + r.w * 0.18, y: r.y + r.h * 0.2, w: r.w * 0.6, h: r.h * 0.6 })); // they may pass behind him, not stay there
    if (W === wide && !still) return; // a story opened: they swim on
    const s = box(page.querySelector('#top .stage')!), u = min(W / 1440, 1.3);
    koi.forEach((k) => {
      k.long = small ? 170 : clamp(W * 0.25, 230, 360); k.box = k.long * 1.32; k.c.width = k.c.height = k.box * 2; k.c.style.width = k.c.style.height = `${k.box}px`; k.goal = null;
      if (small) put(k, W * (k.i ? 0.2 : 0.8), k.i ? s.y + 40 : s.y + s.h - 6, k.i ? -0.6 : PI);
      else if (k.i) put(k, s.x + s.w * 0.53 - 168 * u, s.y + s.h * 0.52 - 243 * u, 2.6); else put(k, W * 0.55 + 244 * u, s.y + s.h * 0.86, 2.3);
    });
  }

  /* ---- one fish ---- */
  function put(k: Koi, x: number, y: number, a: number) { k.a = a; k.node = Array.from({ length: NODES }, (_, i): Point => [x - cos(a) * i * k.long / (NODES - 1), y - sin(a) * i * k.long / (NODES - 1)]); }
  function swim(k: Koi, x: number, y: number, fast: number, dt: number, slow: number) { // steer the head towards x, y; the body follows
    const h = k.node[0], dx = x - h[0], dy = y - h[1], far = hypot(dx, dy), off = wrap(atan2(dy, dx) - k.a), most = (1.15 + k.v / 260) * 330 / k.long, seg = k.long / (NODES - 1);
    const goal = max(slow, min(fast, slow > 100 ? slow + (far - 80) * 1.4 : far * 0.85)) * (abs(off) > 1 ? 0.65 : 1);
    k.v += clamp(goal - k.v, -900 * dt, 900 * dt); k.w += (clamp(off * 2, -most, most) * min(1, k.v / 36) - k.w) * min(1, dt * 5); k.a += k.w * dt; k.beat += dt * (1.5 + k.v / 48);
    h[0] += cos(k.a) * k.v * dt; h[1] += sin(k.a) * k.v * dt;
    for (let i = 1, back = k.a + PI; i < NODES; i++) { const p = k.node[i - 1], q = k.node[i]; back += clamp(wrap(atan2(q[1] - p[1], q[0] - p[0]) - back), -0.17, 0.17); q[0] = p[0] + cos(back) * seg; q[1] = p[1] + sin(back) * seg; }
    return far;
  }
  function round(k: Koi, x: number, y: number, rx: number, ry: number, dt: number) { // on to a circle and along it
    const h = k.node[0], nx = (h[0] - x) / rx, ny = (h[1] - y) / ry, a = atan2(ny, nx) + k.way * (hypot(nx, ny) > 2.2 ? 0.2 : 0.62), out = max(abs(h[0] - x) - rx, abs(h[1] - y) - ry);
    swim(k, x + cos(a) * rx, y + sin(a) * ry, 96 + Math.sqrt(1400 * max(0, out - 20)), dt, 46);
  }
  function draw(k: Koi) {
    const { g, long, pic } = k; if (!pic.complete || !pic.naturalWidth) return;
    const step = long / SLICES, wide = long * pic.naturalHeight / pic.naturalWidth, sw = pic.naturalWidth / SLICES, amp = 0.5 + min(1, k.v / 260) * 0.65, spine: Point[] = [];
    const at = (u: number) => { const i = clamp(floor(u), 0, NODES - 2), f = u - i, [a, b, c, d] = [-1, 0, 1, 2].map((o) => k.node[clamp(i + o, 0, NODES - 1)]); return [0, 1].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * f + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * f * f + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * f ** 3)); };
    for (let i = -1; i <= SLICES + 1; i++) { // the body, plus a beat that grows towards the tail
      const f = clamp(i / SLICES, 0, 1), u = i / SLICES * (NODES - 1), p = at(u), a = at(u - 0.4), b = at(u + 0.4), l = hypot(b[0] - a[0], b[1] - a[1]) || 1, w = long * (0.006 + 0.062 * f ** 1.6) * amp * sin(k.beat - f * 4.6);
      spine.push([p[0] - (b[1] - a[1]) / l * w, p[1] + (b[0] - a[0]) / l * w]);
    }
    const mid = k.node[11], ox = k.box / 2 - mid[0], oy = k.box / 2 - mid[1];
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, k.c.width, k.c.height);
    for (let i = 0; i < SLICES; i++) {
      const a = spine[i], p = spine[i + 1], b = spine[i + 2], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (b[0] - a[0]) / l * 2, y = (b[1] - a[1]) / l * 2;
      g.save(); g.setTransform(x, y, -y, x, (p[0] + ox) * 2, (p[1] + oy) * 2); g.beginPath(); g.rect(0, -wide / 2, step * 1.7, wide); g.clip(); g.clearRect(0, -wide / 2, step * 1.7, wide);
      g.globalCompositeOperation = 'lighter'; g.drawImage(pic, i * sw, 0, min(sw * 1.7, pic.naturalWidth - i * sw), pic.naturalHeight, 0, -wide / 2, min(step * 1.7, (SLICES - i) * step), wide); g.restore();
    }
    k.c.style.transform = `translate(${mid[0] - k.box / 2}px, ${mid[1] - k.box / 2}px)`; k.c.style.opacity = `${k.deep}`;
  }

  /* ---- the pond ---- */
  const inside = (x: number, y: number, r: Box, m = 0) => x > r.x - m && x < r.x + r.w + m && y > r.y - m && y < r.y + r.h + m;
  function drop(x: number, y: number, size: number) { // rings on the water
    for (let i = 0; i < 2; i++) {
      const r = rings[ring = (ring + 1) % rings.length], a = ring * 47; r.style.left = `${x}px`; r.style.top = `${y}px`; r.getAnimations().forEach((o) => o.cancel());
      r.animate([{ opacity: 0.95, transform: `translate(-50%, -50%) rotate(${a}deg) scale(.08)` }, { opacity: 0.6, offset: 0.55 }, { opacity: 0, transform: `translate(-50%, -50%) rotate(${a + 14}deg) scale(${size * (1 - i * 0.42)})` }], { duration: 1900, delay: i * 210, easing: 'cubic-bezier(.16, .8, .4, 1)' });
    }
  }
  function feed(x: number, y: number) { const b = bait.find((o) => !o.on) ?? bait[bites++ % bait.length]; Object.assign(b, { on: true, x, y }); b.e.style.transform = `translate(${x}px, ${y}px)`; b.e.style.opacity = '1'; drop(x, y, 1); }
  function spot(k: Koi) { // an empty place in the window
    let p: Point = [0, 0]; const h = k.node[0];
    for (let n = 0; n < 60; n++) { p = [70 + random() * (W - 140), clamp(top + 60 + random() * (high - 120), 60, H - 60)]; if (!text.some((r) => inside(...p, r, small ? 24 : 95)) && !covers.some((c) => inside(...p, c.r, small ? 10 : 40)) && !kuro.some((r) => inside(...p, r)) && hypot(p[0] - h[0], p[1] - h[1]) > (small ? 120 : 260)) break; }
    return p;
  }
  function around(k: Koi, goal: Point): Point { // the way there, bent around the words
    const h = k.node[0], l = hypot(goal[0] - h[0], goal[1] - h[1]) || 1, near = small ? 60 : 150, px = h[0] + cos(k.a) * near * 0.7, py = h[1] + sin(k.a) * near * 0.7; let x = (goal[0] - h[0]) / l, y = (goal[1] - h[1]) / l;
    for (const r of text) { const dx = px - clamp(px, r.x, r.x + r.w), dy = py - clamp(py, r.y, r.y + r.h), d = hypot(dx, dy); if (d >= near) continue; if (d < 1) { y += py < r.y + r.h / 2 ? -1.2 : 1.2; continue; } const f = (1 - d / near) * 1.5; x += dx / d * f; y += dy / d * f; }
    const m = hypot(x, y) || 1; return [h[0] + x / m * 260, h[1] + y / m * 260];
  }
  function live(dt: number) {
    const taken = new Set(), many = bait.filter((b) => b.on).length > 1, m = mouse && time - mouse.t < 5 ? { x: mouse.x, y: mouse.y + top } : null, cover = m && covers.find((c) => inside(m.x, m.y, c.r))?.r;
    for (const k of koi) {
      const from = k.node[0][1]; if (from < top - 520 || from > top + high + 520) { const up = from < top; put(k, clamp(W * (k.i ? 0.72 : 0.4), 60, W - 60), up ? top - 150 : top + high + 150, up ? PI / 2 : -PI / 2); k.v = 240; k.goal = null; } // left behind by a quick reader: in from the edge
      const h = k.node[0], far = (b: { x: number; y: number }) => hypot(b.x - h[0], b.y - h[1]), b = bait.filter((o) => o.on && !taken.has(o) && o.y > top - 200 && o.y < top + high + 200).sort((p, q) => far(p) - far(q))[0];
      if (b) { if (many) taken.add(b); if (swim(k, b.x, b.y, 430, dt, 60) < 34) { b.on = false; b.e.style.opacity = '0'; drop(b.x, b.y, 0.7); k.goal = null; } }
      else if (m && far(m) < high) { if (cover) round(k, cover.x + cover.w / 2, cover.y + cover.h / 2, cover.w * 0.5, cover.h * 0.56, dt); else round(k, m.x, m.y, 118, 118, dt); k.goal = null; }
      else {
        const away = h[1] < top + 40 || h[1] > top + high - 40; if (!k.goal || (k.left -= dt) < 0 || k.goal[1] < top || k.goal[1] > top + high) { k.goal = spot(k); k.left = 9; }
        const [x, y] = away ? k.goal : around(k, k.goal); swim(k, x, y, away ? 330 : 92, dt, away ? 150 : 48); if (hypot(k.goal[0] - h[0], k.goal[1] - h[1]) < 110) k.goal = null;
      }
      const o = koi[1 - k.i].node[0]; if (hypot(o[0] - h[0], o[1] - h[1]) < 90) k.a += clamp(wrap(k.a - atan2(o[1] - h[1], o[0] - h[0])), -1, 1) * dt * (k.i ? 1.4 : 0.7); // never through each other
      const hidden = [0, 5, 10, 15, 20].some((i) => text.some((r) => inside(...k.node[i], r, k.long * 0.17))); k.deep += clamp((hidden ? 0.26 : 1) - k.deep, -2.4 * dt, 1.1 * dt); // deeper where there is something to read
    }
    covers.forEach((c) => { c.e.classList.toggle('afloat', koi.some((k) => inside(...k.node[6], c.r, 30))); });
  }

  /* one fish is drawn per frame: slow swimmers do not need more, and it halves the work */
  function frame(now: number) { const dt = clamp((now - last) / 1000, 0, 0.05); last = now; time += dt; top = -page.getBoundingClientRect().top; high = innerHeight; live(dt); draw(koi[turn = 1 - turn]); requestAnimationFrame(frame); }
  const all = () => { measure(); koi.forEach(draw); };
  new ResizeObserver(all).observe(page); document.fonts.ready.then(all); koi.forEach((k) => k.pic.addEventListener('load', () => k.box && draw(k)));
  if (still) return;
  measure(); last = performance.now(); requestAnimationFrame(frame);
  page.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') mouse = { x: e.clientX - page.offsetLeft, y: e.clientY, t: time }; /* in the window: the page may scroll below it */ }, { passive: true });
  page.addEventListener('pointerleave', () => { mouse = null; });
  page.addEventListener('click', (e) => { if ((e.target as Element).closest('a, button, video') || getSelection()?.toString()) return; const p = page.getBoundingClientRect(); feed(e.clientX - p.left, e.clientY - p.top); });
}
