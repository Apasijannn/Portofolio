import '@fontsource-variable/bricolage-grotesque';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/500.css';
import '@fontsource/ibm-plex-sans/600.css';
import './rooms.css';
import { createEngine } from './engine';
import { DESK, playInView } from './card';
import { build } from './zhan';
import { sfx } from '../ui/audio';
import type { Hotspot, Room } from './kit';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = $<HTMLCanvasElement>('c'), fade = $('fade'), dots = $('dots'), card = $('card'), sound = $('sound');
const qs = new URLSearchParams(location.search);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
const q = qs.get('quality');
const high = q ? q === 'high' : !coarse && (navigator.hardwareConcurrency || 4) >= 6;

let dotEls: { el: HTMLButtonElement; h: Hotspot }[] = [];

const engine = createEngine(canvas, high, reduced, {
  onHover(h) { for (const d of dotEls) d.el.classList.toggle('is-hot', d.h === h); if (h) sfx.hover(); },
  onPick(h) { if (h) open(h); },
});

/* ------------------------------------------------------------ the laptop */
/** wide windows: the portfolio sits on the laptop's own screen. Upright phones: on a sheet under the laptop. */
const onScreen = () => innerWidth > 760 && innerWidth > innerHeight;
/** pixels to shift the view: on wide windows the keyboard shows below the screen */
const fit = (): [number, number] => { card.classList.toggle('card--screen', onScreen()); card.removeAttribute('style'); return onScreen() ? [0, innerHeight < 500 ? 0 : innerHeight * 0.085] : [0, card.getBoundingClientRect().height / 2]; };
card.innerHTML = DESK; playInView(card);
const slides = card.querySelector<HTMLElement>('.slides')!, last = slides.children.length - 1, steps = card.querySelectorAll<HTMLButtonElement>('.step');
let slideTo = 0;
function open(h: Hotspot, seconds?: number) {
  if (h.act) { h.act(); sfx.click(); return; }
  card.hidden = false; card.classList.remove('is-ready');
  paint(slideTo);
  document.body.classList.add('is-open');
  engine.open(h, ...fit(), seconds);
  if (!seconds) { slides.focus({ preventScroll: true }); sfx.open(); }
}
function close() {
  if (!engine.focus) return;
  engine.open(null, 0, 0);
  document.body.classList.remove('is-open');
  card.hidden = true;
  dotEls[0].el.focus({ preventScroll: true });
  sfx.close();
}
const paint = (n: number) => { card.querySelectorAll('.dock button').forEach((b, i) => b.setAttribute('aria-current', String(i === n))); steps[0].disabled = n === 0; steps[1].disabled = n === last; [...slides.children].forEach((s, i) => s.classList.toggle('is-now', i === n)); };
function go(i: number) {
  const n = Math.max(0, Math.min(last, i)); if (n === slideTo) return;
  sfx.click(); slideTo = n; slides.scrollTo({ left: n * slides.clientWidth, behavior: reduced ? 'auto' : 'smooth' });
}
const now = () => Math.round(slides.scrollLeft / slides.clientWidth);
/* the screen grows with the camera and the window: stay on the same slide */
new ResizeObserver(() => slides.scrollTo({ left: slideTo * slides.clientWidth, behavior: 'instant' })).observe(slides);
slides.addEventListener('scroll', () => { if (slides.clientWidth) paint(now()); });
slides.addEventListener('scrollend', () => { if (slides.clientWidth) slideTo = now(); });
card.addEventListener('click', (e) => {
  const d = (e.target as HTMLElement).closest<HTMLElement>('[data-x],[data-slide],[data-step]')?.dataset;
  if (d?.slide) go(+d.slide); else if (d?.step) go(slideTo + +d.step); else if (d) close();
});
/* one turn of the wheel, one slide; a sideways swipe on a touchpad scrolls by itself */
let wheelAt = 0;
addEventListener('wheel', (e) => {
  if (!engine.focus || !onScreen() || (Math.abs(e.deltaX) > Math.abs(e.deltaY) && slides.contains(e.target as Node))) return;
  e.preventDefault(); const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
  if (Math.abs(d) < 8 || e.timeStamp - wheelAt < 480) return;
  wheelAt = e.timeStamp; go(slideTo + Math.sign(d));
}, { passive: false });
let dragX: number | null = null;
slides.addEventListener('pointerdown', (e) => { dragX = e.pointerType === 'mouse' ? e.clientX : null; });
addEventListener('pointerup', (e) => { if (dragX !== null && Math.abs(e.clientX - dragX) > 50) go(slideTo + (e.clientX < dragX ? 1 : -1)); dragX = null; });

/* ------------------------------------------------------------ dots */
function buildDots(r: Room) {
  dots.innerHTML = '';
  dotEls = r.hotspots.map((h) => {
    const el = document.createElement('button');
    el.type = 'button'; el.setAttribute('aria-label', h.label); el.className = `dot${h.act ? ' dot--toy' : ''}${h.quiet ? ' dot--quiet' : ''}`;
    el.innerHTML = `<i></i><span>${h.label}</span>`;
    el.addEventListener('click', () => { if (!h.act) engine.reveal(h); open(h); });
    el.addEventListener('focus', () => { if (el.matches(':focus-visible') && !engine.focus) engine.reveal(h); });
    dots.append(el);
    return { el, h };
  });
}
const pt = { x: 0, y: 0, on: false };
function placeDots() {
  requestAnimationFrame(placeDots);
  if (!engine.room) return;
  const flip = innerWidth - 150; // read once: after a style write it forces a layout
  const scr = card.classList.contains('card--screen') && engine.focus?.screen;
  if (scr) {
    engine.screen(scr[0], pt); const l = pt.x, t = pt.y; engine.screen(scr[1], pt);
    card.style.cssText = `left:${Math.floor(l) - 1}px;top:${Math.floor(t) - 1}px;width:${Math.ceil(pt.x - l) + 3}px;height:${Math.ceil(pt.y - t) + 3}px`;
    card.classList.toggle('is-ready', engine.settled);
  }
  for (const d of dotEls) {
    engine.screen(d.h.anchor, pt);
    d.el.style.transform = `translate(${pt.x.toFixed(1)}px,${pt.y.toFixed(1)}px)`;
    d.el.classList.toggle('is-off', !pt.on);
    d.el.classList.toggle('is-flip', pt.x > flip);
  }
}

addEventListener('keydown', (e) => {
  if (e.key === 'Escape') close();
  if (engine.focus && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); go(slideTo + (e.key === 'ArrowRight' ? 1 : -1)); }
});
addEventListener('resize', () => { if (engine.focus) engine.open(engine.focus, ...fit()); });
const paintSound = () => sound.setAttribute('aria-pressed', String(sfx.enabled));
sound.addEventListener('click', () => { sfx.set(!sfx.enabled); paintSound(); });
paintSound();

(window as unknown as { __rooms: unknown }).__rooms = { engine, open: (id: string) => open(engine.room!.hotspots.find((h) => h.id === id)!), close };
fade.classList.add('is-on');
/* the display's own refresh rate: from the quicker quarter of the first frames, while the files load */
void (async () => {
  const d: number[] = []; let a = await new Promise(requestAnimationFrame);
  for (let i = 0; i < 24; i++) { const b = await new Promise<number>(requestAnimationFrame); d.push(b - a); a = b; }
  engine.pace(1000 / d.sort((x, y) => x - y)[4]);
})();
void Promise.all(['800 40px "Bricolage Grotesque Variable"', '500 20px "IBM Plex Sans"'].map((f) => document.fonts.load(f))).then(async () => {
  const room = await build(engine.renderer, high, reduced);
  await engine.warm(room);
  engine.setRoom(room); buildDots(room); engine.start(); placeDots();
  fade.classList.remove('is-on');
  /* a look at the room, then straight to the laptop */
  setTimeout(() => { if (!engine.focus) open(room.hotspots[0], reduced ? 0.01 : 2); }, reduced ? 0 : 700);
});
