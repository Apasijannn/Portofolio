import { profile } from '../data/profile';
import { showcase as projects, type Project } from '../data/projects';
import { skillGroups } from '../data/skills';
import { saveLog } from '../data/experience';

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
export const out = (href: string, label: string, cls: string) => `<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
/** a game's gameplay loop: starts on its main menu, plays only while it is on screen (see playInView) */
export const clip = (p: Project) => `<video src="${esc(p.clip!)}.mp4" poster="${esc(p.clip!)}.webp" width="1280" height="720" muted loop playsinline preload="none" aria-label="${esc(p.title)}: main menu and gameplay"></video>`;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const seen = new IntersectionObserver((es) => { for (const e of es) { const v = e.target as HTMLVideoElement; if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); } }, { threshold: 0.3 });
export function playInView(root: HTMLElement) { for (const v of root.querySelectorAll('video')) if (calm) v.controls = true; else seen.observe(v); }
export const links = (p: Project) => `<p class="links">${p.links.map((l, i) => out(l.href, esc(l.label), i ? 'go' : 'go go--main')).join('')}</p>`;
export const facts = (p: Project) => esc([p.engine, p.date?.replace(' – ', ' to ')].filter(Boolean).join(', '));

/* ---------------------------------------------------------------- the laptop: hello first, then everything else sideways */
const ICON = { skills: 'm8 6-6 6 6 6M16 6l6 6-6 6', log: 'M7 3h10v6a5 5 0 0 1-10 0zM7 5H3v1a4 4 0 0 0 4 4M17 5h4v1a4 4 0 0 1-4 4M12 14v6M8 21h8', contact: 'M3 5h18v14H3zM3 6l9 7 9-7' };
const LOGO = 'M347 304.5V277C347 243 368 220 401 220H676V225L530 304.5ZM333 501.5L476 426H676.5V466C676.5 499 657 520 625 520H333Z', SLASH = 'M676 225L530 304.5C494 324 462 350 436 379L396 425L352 476L333 501.5L476 426C500 413 522 399 541 382C572 353 600 319 628 285Z';
/** one dock button per slide; kit.ts draws the same dock on the 3D screen */
export const DOCK: { label: string; img?: string; icon?: string; logo?: [string, string] }[] = [
  { label: 'Hello', logo: [LOGO, SLASH] },
  ...projects.map((p) => ({ label: p.title, img: p.clip ? `${p.clip}.webp` : p.cover })),
  { label: 'Skills', icon: ICON.skills }, { label: 'Save log', icon: ICON.log }, { label: 'Contact', icon: ICON.contact },
];
/** a short name and the rest: "Gamevidia — Arkavidia 11.0" */
const stop = (e: (typeof saveLog)[number]) => { const [name, rest] = e.kind === 'milestone' ? ['Internship'] : e.title.split(' — '); return `<li${e.kind === 'milestone' ? ' class="next"' : ''}><time>${esc(e.date.replace(' – ', ' to '))}</time><strong>${esc(name)}</strong>${e.result ? `<em>${esc(e.result)}</em>` : ''}${rest ? `<span>${esc(rest)}</span>` : ''}</li>`; };
const SLIDES = [
  `<h2>Hi, I’m ${esc(profile.shortName)}.</h2><p class="lead">Game programmer and AI Engineering student at ITS.</p><p>Open to internships from January 2027.</p>
    <p class="links"><button class="go go--main" type="button" data-slide="1">View projects</button>${profile.cvUrl ? out(profile.cvUrl, 'CV', 'go') : ''}</p>`,
  ...projects.map((p) => `<div class="play">${clip(p)}</div><div class="info">${p.award ? `<p class="won">${esc(p.award)}</p>` : ''}<h2>${esc(p.title)}</h2><p>${esc(p.description)}</p><p class="quiet">${facts(p)}</p>${links(p)}</div>`),
  `<h2>Skills</h2><div class="cols">${skillGroups.map((g) => `<section><h3>${esc(g.title)}</h3><ul>${g.items.slice(0, 4).map((s) => `<li>${esc(s.name)}</li>`).join('')}</ul></section>`).join('')}</div>`,
  `<h2>Save log</h2><ol class="log">${[...saveLog].reverse().map(stop).join('')}</ol>`,
  `<h2>Say hi.</h2>${profile.email ? `<a class="mail" href="mailto:${esc(profile.email)}">${esc(profile.email)}</a>` : ''}<p class="links">${profile.links.map((l) => out(l.href, esc(l.label), 'go')).join('')}</p>`,
];
const kind = (i: number) => (i === 0 ? 'hi' : i <= projects.length ? 'one' : i === DOCK.length - 2 ? 'text wide' : 'text');
const svg = (d: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
export const DESK = `<button class="card__x" type="button" data-x aria-label="Step back and look around the room">${svg('m6 6 12 12M18 6 6 18')}</button>
  <div class="slides" tabindex="0" role="group" aria-label="Portfolio, scroll sideways">${SLIDES.map((h, i) => `<section class="slide ${kind(i)}" aria-label="${esc(DOCK[i].label)}">${h}</section>`).join('')}</div>
  <div class="bar"><button class="step" type="button" data-step="-1" aria-label="Previous">${svg('m15 5-7 7 7 7')}</button>
  <nav class="dock" aria-label="Portfolio">${DOCK.map((d, i) => `<button type="button" data-slide="${i}" aria-label="${esc(d.label)}" title="${esc(d.label)}"${d.img ? ` style="background-image:url(${esc(d.img)})"` : ''}>${d.icon ? svg(d.icon) : d.logo ? `<svg viewBox="333 220 344 300" fill="currentColor" aria-hidden="true"><path d="${d.logo[0]}"/><path fill="#ea3625" d="${d.logo[1]}"/></svg>` : ''}</button>`).join('')}</nav><button class="step" type="button" data-step="1" aria-label="Next">${svg('m9 5 7 7-7 7')}</button></div>`;
