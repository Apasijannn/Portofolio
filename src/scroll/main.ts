import '@fontsource-variable/figtree';
import '@fontsource/protest-revolution/latin-400.css';
import './scroll.css';
import { startCursor } from './cursor';
import { startDetail } from './detail';
import { startKoi } from './koi';
import { logo, seal } from './logo';
import { showcase, type Project } from '../data/projects';
import { profile } from '../data/profile';
import { skillGroups } from '../data/skills';
import { esc, facts, out } from '../rooms/card';

/* Ink and two koi, top to bottom: Kuro says hi on paper, black ink carries three games and the skills, paper again for goodbye. The browser does all the scrolling. */
const $ = <T extends HTMLElement>(s: string, el: ParentNode = document) => el.querySelector<T>(s)!;
const [first, last] = profile.name.split(' '), ink = (name: string) => `assets/ink/${name}.webp`;
const words = ['Gameplay programming', 'Water simulation', 'Adaptive difficulty', 'Game jams'];

/* a button cut from paper, and one drawn with a thin brush */
const SOLID = '<path fill="currentColor" d="M3 5C40 1.5 88 4 128 2.5C156 1.6 180 3 197 2C199 16 196.5 30 198.5 44C198.8 50 198 55 197 57.5C160 59.5 120 56.5 82 58.5C54 59.6 26 57 2.5 58C1 44 3.6 32 1.6 20C1.2 14 1.8 9 3 5Z"/>';
const DRAWN = '<path fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke" d="M4 4C44 2.4 90 4.6 130 3C158 2.2 180 3.6 196 3C197.6 18 195.6 32 197 46C197.2 51 196.8 54 196 57C158 58.2 118 55.8 80 57.4C52 58.2 26 56.4 3.6 57C2.4 44 4.4 32 2.8 20C2.4 14 3 8 4 4Z"/>';
const panel = (attrs: string, label: string, shape: string) => `<a class="panel${shape === SOLID ? ' panel--solid' : ''}" ${attrs}><svg viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true">${shape}</svg><span>${label}</span></a>`;
const dot = (d: string) => `<i class="dot"><svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg></i>`;
/* the first link of a game: playing it, or its source where there is nothing to play in a browser */
const PLAY = '<svg width="13" height="15" viewBox="0 0 13 15" aria-hidden="true"><path fill="currentColor" d="M1 1.6C5 3.2 9 5.4 12.4 7.6C9 9.8 5 12 1 13.8C.5 9.6 .5 5.6 1 1.6Z"/></svg>';
const go = (p: Project) => { const { label, href } = p.links[0], play = label.startsWith('Play'); return panel(`href="${esc(href)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(play ? `Play ${p.title} on itch.io` : `${p.title}, ${label.toLowerCase().replace('github', 'GitHub')}`)}"`, play ? `${PLAY}Play` : 'Source', play ? SOLID : DRAWN); };
const cv = `href="${esc(profile.cvUrl)}" target="_blank" rel="noopener"`;

$('#page').innerHTML = `
<header id="bar">
  <a class="bar__name" href="#top" aria-label="${esc(profile.name)}, back to top">${logo}</a>
  <nav aria-label="Sections"><a href="#projects">Projects</a><a href="#skills">Skills</a><a href="#contact">Contact</a><a class="wide" href="rooms.html">My room</a></nav>
</header>
<div class="water" aria-hidden="true"></div>
<main>
<section id="top">
  <div class="text">
    <div class="who">
      <p class="who__role">Game Programmer</p>
      <div class="who__name"><h1>${esc(first)}<br />${esc(last)}.</h1>${seal}</div>
      <p class="who__campus">Artificial Intelligence Engineering<br />Institut Teknologi Sepuluh Nopember (ITS)</p>
      <p class="who__open">Open to internships from January 2027.</p>
    </div>
    <p class="who__go">${panel('href="#projects"', 'View projects', SOLID)}${panel(cv, 'CV', DRAWN)}</p>
  </div>
  <div class="stage"><div class="kuro"><canvas aria-hidden="true"></canvas><button type="button" aria-label="Say hi to Kuro, the black robot cat ninja"></button></div><p class="says">Hi, I’m Kuro!</p></div>
  <p class="feed">Click the water to feed them.</p>
</section>
<div class="belt" aria-hidden="true"><div>${[0, 1].map(() => `<p>${[...words, ...words].map((w) => `<span>${w}</span>`).join('')}</p>`).join('')}</div></div>
<section id="projects" class="sec">
  <h2>Featured projects.</h2>
  <div class="games">${showcase.map((p) => `<article class="game" data-game="${p.id}"><img src="${ink(p.id)}" width="1340" height="780" loading="lazy" alt="${esc(p.coverAlt)}, painted in ink" />
    <h3>${esc(p.title)}</h3>${p.award ? `<p class="award">${esc(p.award)}</p>` : ''}<p class="soft">${esc(p.engine)}, team of ${p.team!.size}</p>
    <div class="game__go">${go(p)}<button type="button" aria-label="How ${esc(p.title)} works">${dot('M9 2v14M2 9h14')}How it works</button></div></article>`).join('')}</div>
  ${showcase.map((p) => `<article class="story" data-game="${p.id}" hidden>
    <div class="story__film"><video src="${p.clip}.mp4" poster="${p.clip}.webp" muted loop playsinline preload="none" aria-label="${esc(p.title)}: main menu and gameplay"></video><img src="${ink(`${p.id}-frame`)}" loading="lazy" alt="" /><img class="wet" src="${ink(p.id)}" loading="lazy" alt="" /></div>
    <div><h3 tabindex="-1">${esc(p.title)}</h3><p class="soft">${facts(p)}, team of ${p.team!.size}${p.award ? `<br /><strong>${esc(p.award)}</strong>` : ''}</p><p>${esc(p.description)}</p>
      <h4>My part</h4><p class="soft">${esc(p.contributions[0])}</p><h4>How it works</h4><p class="soft">${esc(p.highlights[0])}</p>
      <p class="links">${p.links.map((l) => out(l.href, esc(l.label), 'link')).join('')}</p></div></article>`).join('')}
  <button type="button" class="shut" hidden>${dot('M3 3l12 12M15 3L3 15')}All projects</button>
</section>
<section id="skills" class="sec">
  <h2>Skills</h2>
  <div class="cols">${skillGroups.map((g) => `<div><h3>${esc(g.title)}</h3><ul>${g.items.slice(0, 4).map((s) => `<li>${esc(s.name)}</li>`).join('')}</ul></div>`).join('')}</div>
</section>
<section id="contact">
  <div class="shore" aria-hidden="true"><img src="${ink('bottom')}" loading="lazy" alt="" /></div>
  <div class="text">
    <h2>Looking for a game programmer?</h2>
    <p class="mail"><a href="mailto:${esc(profile.email)}">${esc(profile.email)}</a><button type="button" aria-live="polite">Copy</button></p>
    <p class="links">${profile.links.map((l) => out(l.href, esc(l.label), 'link')).join('')}<a class="link" ${cv}>CV</a><a class="link" href="rooms.html">My room</a></p>
  </div>
  <div class="stage"><div class="kuro kuro--bye"><img src="${ink('kuro-play')}" width="932" height="873" loading="lazy" alt="Kuro in his red scarf, holding a game controller" /><button type="button" aria-label="Wave goodbye to Kuro"></button></div><p class="says">See you around!</p>${seal}</div>
</section>
</main>`;
startKoi($('#page'), $('.water'), [ink('koi-white'), ink('koi-black')]);

/* the page never waits for the 3D; without it, the painted Kuro stays in both places */
const boxes = [...document.querySelectorAll<HTMLElement>('.kuro')];
Promise.all([import('./kuro'), fetch('assets/kuro/kuro-shinobi.bin').then((r) => { if (!r.ok) throw new Error(`Kuro: ${r.status}`); return new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); })])
  .then(([m, glb]) => m.startKuro(boxes, glb, [ink('fire-a'), ink('fire-b')]))
  .catch((e) => { console.info('Page without 3D:', e); boxes.forEach((b) => b.querySelector('button')!.remove()); boxes[0].querySelector('canvas')!.outerHTML = `<img src="${ink('kuro-wave')}" width="980" height="870" alt="Kuro, a black robot cat ninja in a red scarf, waving" />`; });
startDetail($('#projects'));
startCursor();

$('.mail button').addEventListener('click', async (e) => {
  const say = e.currentTarget as HTMLElement;
  try { await navigator.clipboard.writeText(profile.email); say.textContent = 'Copied'; } catch { say.textContent = 'Select it'; }
  setTimeout(() => { say.textContent = 'Copy'; }, 1800);
});

/* the menu steps aside on the way down, comes back on the way up, and marks the section a third of the way down the window */
const bar = $('#bar'); let was = scrollY;
addEventListener('scroll', () => { if (Math.abs(scrollY - was) < 8) return; bar.classList.toggle('is-away', scrollY > was && scrollY > 200); was = scrollY; }, { passive: true });
const here = new IntersectionObserver((es) => {
  for (const e of es) { const a = bar.querySelector(`nav a[href="#${e.target.id}"]`); if (e.isIntersecting) a?.setAttribute('aria-current', 'true'); else a?.removeAttribute('aria-current'); }
}, { rootMargin: '-30% 0px -70% 0px' });
document.querySelectorAll('main section[id]').forEach((el) => here.observe(el));
