// Scrolls through scroll.html. Dev server must be running on 5173.
// node scripts/qa-scroll.mjs  (twenty windows to fit in, six sizes to click through, reduced motion, no WebGL; only the first: node scripts/qa-scroll.mjs fit)
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
let bad = 0; const fail = (...m) => { bad++; console.log('FAIL', ...m); };
async function run(name, width, height, extra = {}) {
  const mobile = width < 760, c = await b.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile, permissions: ['clipboard-read', 'clipboard-write'], ...extra }), p = await c.newPage(); p.setDefaultTimeout(20000);
  const calm = extra.reducedMotion === 'reduce';
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && fail(name, m.text().slice(0, 300))); p.on('pageerror', (e) => fail(name, e.stack)); p.on('requestfailed', (r) => !/ERR_ABORTED/.test(r.failure()?.errorText) && fail(name, r.url())); p.on('response', (r) => r.status() >= 400 && fail(name, r.status(), r.url()));
  try {
    await p.goto('http://localhost:5173/scroll.html');
    // Kuro: hovers (or holds still), says hello, answers a click with his next move, and goes back to hovering
    await p.waitForSelector('#top .is-3d', { timeout: 30000 });
    const frames = () => p.evaluate(() => new Promise((r) => { const a = window.__kuro.renderer.info.render.frame; setTimeout(() => r(window.__kuro.renderer.info.render.frame - a), 400); }));
    const rest = () => p.waitForFunction(() => window.__kuro.clip === 'Hover', null, { timeout: 9000 }).catch(() => fail(name, 'does not go back to Hover'));
    const flames = () => p.evaluate(() => window.__kuro.fire);
    if (!calm) await p.waitForFunction(() => window.__kuro.clip === 'Wave', null, { timeout: 6000 }).catch(() => fail(name, 'no hello')); await rest();
    const seen = await p.evaluate(() => { const c = document.querySelector('#top .kuro canvas'); return !!c && c.width >= c.clientWidth * Math.min(2, devicePixelRatio) - 1; }); if (!seen) fail(name, 'Kuro not in the banner, or not sharp');
    if (!calm && await frames() < 3) fail(name, 'does not hover'); if (await flames()) fail(name, 'fire while he only hovers');
    for (const [i, clip] of ['Wave', 'Wow', 'Slash'].entries()) {
      if (i !== 1) await p.click('#top .kuro button'); else { await p.focus('#top .kuro button'); await p.keyboard.press('Enter'); }
      const c = await p.evaluate(() => window.__kuro.clip); if (c !== clip) fail(name, 'expected', clip, 'got', c);
      if (clip === 'Slash') await p.waitForFunction(() => window.__kuro.fire > 0, null, { timeout: 4000 }).catch(() => fail(name, 'no fire with the sword')); else if (await flames()) fail(name, 'fire during', clip);
      await rest();
    }
    if (calm) { await p.waitForTimeout(1000); const n = await frames(); if (n) fail(name, 'keeps moving after a move', n); }
    const s = await p.evaluate(() => { const box = (q) => document.querySelector(q).getBoundingClientRect(), r = [...document.querySelectorAll('.game')].map((g) => g.getBoundingClientRect()), n = box('#top h1');
      return { games: [...document.querySelectorAll('.game h3')].map((x) => x.textContent).join() === 'WATERWAYS,Bits & Bonds,Tactical Outpost: Blackout', fits: document.documentElement.scrollWidth <= innerWidth, dash: !/[\u2013\u2014]/.test(document.body.innerText), name: n.left >= 0 && n.right <= innerWidth, row: innerWidth < 700 || new Set(r.map((q) => Math.round(q.top))).size === 1 && Math.max(...r.map((q) => q.width)) - Math.min(...r.map((q) => q.width)) < 1, safe: !document.querySelector('a[target=_blank]:not([rel~=noopener])') }; });
    if (Object.values(s).includes(false)) fail(name, 'layout', JSON.stringify(s));
    await p.evaluate(() => document.querySelector('#projects').scrollIntoView({ behavior: 'instant' })); await p.waitForTimeout(500);
    { const n = await frames(); if (n) fail(name, 'Kuro still drawn while out of sight', n); }
    await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await p.waitForFunction(() => document.querySelector('#bar').getBoundingClientRect().top === 0); // the menu is back
    // Wet ink: the right arrow everywhere, letters keep the text cursor, a line only while the mouse moves, nothing on touch
    if (mobile) { if (await p.evaluate(() => !!document.querySelector('.trail, .ink-cursor'))) fail(name, 'cursor on a touch screen'); }
    else {
      const want = { '.bar__name': 'link', '#bar nav a': 'link', '#top h1': 'text', '.panel--solid': 'link', '#top .kuro button': 'link', '.game button': 'link', '#skills li': 'text', '#contact .mail a': 'link', '.kuro--bye button': 'link' }, bent = [], look = { link: /^image-set\(.*\) 2 3, pointer$/s, arrow: /^image-set\(.*\) 2 3, default$/s, text: /^text$/ };
      const css = (at) => p.evaluate(([x, y]) => getComputedStyle(document.elementFromPoint(x, y)).cursor, at);
      for (const [q, kind] of Object.entries(want)) {
        const at = await p.evaluate(([q, text]) => { const el = document.querySelector(q); if (!el.closest('#bar')) scrollTo({ top: el.getBoundingClientRect().top + scrollY - innerHeight / 2, behavior: 'instant' }); if (text) { const g = document.createRange(); g.selectNodeContents(el.firstChild); const r = g.getClientRects()[0]; return [r.left + 8, r.top + r.height / 2]; } const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [q, kind === 'text']);
        await p.mouse.move(at[0], at[1]); await p.waitForTimeout(100); const c = await css(at); if (!look[kind].test(c)) bent.push(`${q} ${c.slice(-40)}`);
      }
      await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); const empty = [width * 0.3, height - 14]; await p.mouse.move(...empty); await p.waitForTimeout(100); if (!look.arrow.test(await css(empty))) bent.push('empty place');
      if (bent.length) fail(name, 'cursor', bent.join(' | '));
      for (let i = 0; i < 12; i++) await p.mouse.move(empty[0] + i * 12, empty[1] - i * 2);
      if (await p.evaluate(() => document.querySelector('.trail').hidden) !== calm) fail(name, 'wet line', calm ? 'with reduced motion' : 'missing');
      await p.waitForFunction(() => document.querySelector('.trail').hidden, null, { timeout: 4000 }).catch(() => fail(name, 'the line never dries'));
    }
    // two koi swim in the window and eat what is dropped; with reduced motion they lie still and nothing can be dropped
    {
      const koi = () => p.evaluate(() => [...document.querySelectorAll('.water canvas')].map((c) => c.style.transform).join()), food = () => p.evaluate(() => [...document.querySelectorAll('.water i')].filter((i) => i.style.opacity === '1').length);
      await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); const a = await koi(); await p.waitForTimeout(500); const z = await koi(); if (a.split('translate').length !== 3 || (a === z) !== calm) fail(name, 'koi', a, z);
      const at = await p.evaluate(() => { for (let y = 90; y < innerHeight - 20; y += 20) for (let x = 40; x < innerWidth - 40; x += 20) if (!document.elementFromPoint(x, y).closest('a, button, .who, #bar')) return [x, y]; }); await p.mouse.click(...at);
      if (await food() !== (calm ? 0 : 1)) fail(name, 'food', at.join()); await p.waitForFunction(() => ![...document.querySelectorAll('.water i')].some((i) => i.style.opacity === '1'), null, { timeout: 15000 }).catch(() => fail(name, 'food not eaten'));
      if (!calm) for (const q of ['#skills', '#contact']) { // they come along
        await p.evaluate((q) => document.querySelector(q).scrollIntoView({ behavior: 'instant' }), q); await p.waitForFunction(() => [...document.querySelectorAll('.water canvas')].every((c) => { const r = c.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }), null, { timeout: 8000 }).catch(() => fail(name, 'koi stay behind', q));
      }
      await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    }
    // Play (or Source) sits above the card's own click area and leads to the game; the award is stamped on WATERWAYS only
    const go = await p.evaluate(() => [...document.querySelectorAll('.game .panel')].map((a) => { a.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = a.getBoundingClientRect(); return `${a.textContent} ${a.href.split('/').pop()} ${a.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))}`; }).join());
    if (go !== 'Play waterways true,Play bits-bonds true,Source Mini-Project-TacticalOutpost-Game true' || await p.locator('.award').count() !== 1) fail(name, `play buttons: ${go}`);
    // a cover opens in place by mouse or keyboard, its recording runs, and closing gives the focus back
    for (const [i, id] of ['waterways', 'bits-and-bonds', 'tactical-outpost'].entries()) {
      const b = p.locator(`.game[data-game=${id}] button`); await b.evaluate((x) => x.scrollIntoView({ block: 'center', behavior: 'instant' }));
      if (i) { await b.focus(); await p.keyboard.press('Enter'); } else await b.click();
      const r = await p.waitForFunction(([q, calm]) => { const d = document.querySelector(`.story[data-game=${q}]`), v = d.querySelector('video'); return !d.hidden && document.activeElement === d.querySelector('h3') && document.querySelector('.games').hidden && (calm ? v.paused && v.controls : v.currentTime > 0.1); }, [id, calm]).then(() => p.evaluate((q) => { const d = document.querySelector(`.story[data-game=${q}]`); return { fits: d.scrollWidth <= d.clientWidth && document.documentElement.scrollWidth <= innerWidth, one: document.querySelectorAll('.story:not([hidden])').length === 1, link: !!d.querySelector('.links a'), dash: !/[\u2013\u2014]/.test(d.innerText) }; }, id)).catch(() => ({ opens: false }));
      if (Object.values(r).includes(false)) fail(name, id, 'opened', JSON.stringify(r));
      if (i === 1) await p.click('.shut'); else await p.keyboard.press('Escape');
      await p.waitForFunction((q) => !document.querySelector('.games').hidden && document.querySelector('.shut').hidden && [...document.querySelectorAll('video')].every((v) => v.paused) && document.activeElement === document.querySelector(`.game[data-game=${q}] button`), id).catch(() => fail(name, id, 'does not close'));
    }
    const belt = await p.evaluate(async () => { const d = document.querySelector('.belt > div'), at = () => getComputedStyle(d).transform; d.scrollIntoView({ block: 'center', behavior: 'instant' }); const a = at(); await new Promise((r) => setTimeout(r, 500)); return a !== at(); }); if (belt === calm) fail(name, 'belt', belt);
    if (await p.evaluate(() => [...document.querySelectorAll('#skills li, .mail, .game > :not(button)')].some((t) => t.scrollWidth > t.clientWidth + 1))) fail(name, 'text sticks out of its box');
    await p.locator('.mail button').click(); await p.waitForFunction(() => document.querySelector('.mail button').textContent.includes('Copied')).catch(() => fail(name, 'address not copied'));
    if (!/^[^@ ]+@[^@ ]+$/.test(await p.evaluate(() => navigator.clipboard.readText()).catch(() => ''))) fail(name, 'clipboard is not the address');
    // the menu lands on each section, marks it, and shows its title below the bar
    for (const id of mobile ? ['contact', 'projects'] : ['skills', 'contact', 'projects']) {
      await p.evaluate(() => { scrollBy({ top: 40, behavior: 'instant' }); }); await p.waitForTimeout(100); await p.evaluate(() => scrollBy({ top: -60, behavior: 'instant' })); await p.waitForTimeout(600); // a little way up brings the menu back
      await p.click(`#bar a[href="#${id}"]`); await p.waitForFunction((i) => { const t = document.querySelector(`#${i} h2`).getBoundingClientRect(); return document.querySelector(`#bar a[href="#${i}"]`).getAttribute('aria-current') === 'true' && t.top > document.querySelector('#bar').offsetHeight - 2 && t.bottom < innerHeight; }, id).catch(() => fail(name, 'menu', id));
    }
    // Kuro comes along to the end, waves goodbye, and is back at the top; the mail and CV links work
    await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await p.waitForTimeout(700);
    await p.evaluate(() => document.querySelector('.kuro--bye').scrollIntoView({ block: 'center', behavior: 'instant' }));
    await p.waitForFunction((calm) => document.querySelector('.kuro--bye canvas') && (calm || window.__kuro.clip === 'Wave'), calm, { timeout: 8000 }).catch(() => fail(name, 'no goodbye'));
    if (!calm && !await frames()) fail(name, 'Kuro does not move at the end');
    const end = await p.evaluate(async () => { const cv = await fetch(document.querySelector('.who__go a[href$=".pdf"]').href); return { painting: getComputedStyle(document.querySelector('.kuro--bye img')).display === 'none', mail: /^mailto:.+@.+/.test(document.querySelector('#contact .mail a').getAttribute('href')), cv: cv.headers.get('content-type') === 'application/pdf' }; });
    if (Object.values(end).includes(false)) fail(name, 'end of page', JSON.stringify(end));
    await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await p.waitForFunction(() => document.querySelector('#top .kuro canvas'), null, { timeout: 6000 }).catch(() => fail(name, 'Kuro did not come back up'));
    if (!calm && !await frames()) fail(name, 'Kuro does not start again at the top');
    console.log(name, 'done');
  } catch (e) { fail(name, e.message.slice(0, 700)); }
  await c.close();
}
// two at a time: more 3D pages than that starve each other on one GPU
// name sizes to run only those, one after another: node scripts/qa-scroll.mjs desktop "small laptop"
const only = process.argv.slice(2); let turn = Promise.resolve();
// on every window the first and the last screen show all of Kuro, clear of the words, the menu and the edges
async function fit(sizes) {
  const c = await b.newContext({ reducedMotion: 'reduce' }), p = await c.newPage(); await p.goto('http://localhost:5173/scroll.html'); await p.waitForSelector('#top .is-3d', { timeout: 30000 });
  for (const [w, h] of sizes) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(250);
    for (const id of ['top', 'contact']) {
      await p.evaluate((i) => scrollTo({ top: i === 'top' ? 0 : 1e6, behavior: 'instant' }), id); await p.waitForTimeout(250);
      const r = await p.evaluate((i) => {
        const q = document.querySelector(`#${i} .kuro`).getBoundingClientRect(), k = { left: q.left + q.width * .15, right: q.left + q.width * .83, top: q.top + q.height * .18, bottom: q.top + q.height * .82 }; // his ears, scarf, tail and base inside the canvas
        const words = [...document.querySelectorAll(`#${i} :is(h1, h2, .who__campus, .who__open, .feed, .mail a, .mail button, .links a, .panel)`)].map((e) => { const g = document.createRange(); g.selectNodeContents(e); return e.matches('.panel') ? e.getBoundingClientRect() : g.getBoundingClientRect(); });
        const belt = document.querySelector('.belt').getBoundingClientRect(), page = document.documentElement;
        return { whole: k.left >= 0 && k.right <= innerWidth && k.top >= document.querySelector('#bar').offsetHeight - 12 && k.bottom <= innerHeight, big: (k.bottom - k.top) > Math.min(innerHeight * .24, innerWidth * .4), words: words.every((x) => x.left >= 0 && x.right <= innerWidth && x.top >= 0 && x.bottom <= innerHeight), apart: words.every((x) => x.right <= k.left + 2 || x.left >= k.right || x.bottom <= k.top + 2 || x.top >= k.bottom), level: i !== 'top' || Math.abs(belt.top - innerHeight) < 2, wide: page.scrollWidth <= innerWidth };
      }, id);
      if (Object.values(r).includes(false)) fail(`${w}x${h}`, id, JSON.stringify(r));
    }
  }
  await c.close(); console.log('fit done');
}
const FIT = [[1920, 945], [1521, 746], [1351, 633], [1280, 585], [2545, 1300], [3440, 1300], [1009, 700], [1180, 740], [900, 860], [656, 800], [820, 1106], [768, 954], [1024, 1292], [430, 830], [412, 760], [390, 664], [375, 632], [360, 612], [844, 360], [915, 380]];
const lane = async (...sizes) => { for (const a of sizes) if (!only.length) await run(...a); else if (only.includes(a[0])) await (turn = turn.then(() => run(...a))); };
if (!only.length || only.includes('fit')) await fit(FIT);
if (only[0] !== 'fit') await Promise.all([lane(['desktop', 1440, 900], ['phone', 390, 844], ['tablet', 1024, 768]), lane(['small laptop', 1366, 640], ['small phone', 360, 640], ['reduced motion', 1920, 1080, { reducedMotion: 'reduce' }])]);
// no WebGL: the page still works, with a picture of him
{ const c = await chromium.launch({ channel: 'chrome', headless: true, args: ['--disable-gpu', '--disable-software-rasterizer', '--disable-3d-apis'] }), p = await c.newPage(); await p.goto('http://localhost:5173/scroll.html'); await p.waitForSelector('#top .kuro img', { timeout: 15000 }).catch(() => fail('no WebGL', 'no picture')); await c.close(); }
await b.close(); console.log(bad ? `${bad} problems` : 'all good'); process.exit(bad ? 1 : 0);
