// Walks through the laptop of rooms.html, then looks everywhere in the room. Dev server must be running on 5173.
// node scripts/qa-rooms.mjs  (desktop and phone)
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
let bad = 0; const fail = (...m) => { bad++; console.log('FAIL', ...m); };
async function run(mobile) {
  const room = mobile ? 'mobile' : 'desktop';
  const c = await b.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 }, isMobile: mobile, hasTouch: mobile }), p = await c.newPage();
  p.setDefaultTimeout(20000);
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && fail(room, m.text().slice(0, 300))); p.on('pageerror', (e) => fail(room, e.message)); p.on('requestfailed', (r) => !/ERR_ABORTED/.test(r.failure()?.errorText) && fail(room, r.url()));
  try {
    await p.goto('http://localhost:5173/rooms.html?quality=low'); await p.waitForFunction(() => window.__rooms?.engine.room);
    /* the camera goes to the laptop by itself */
    await p.waitForFunction(() => document.body.classList.contains('is-open') && window.__rooms.engine.settled); await p.waitForTimeout(500);
    const names = await p.evaluate(() => [...document.querySelectorAll('.slide')].map((x) => x.getAttribute('aria-label')).join());
    if (names !== 'Hello,WATERWAYS,Bits & Bonds,Tactical Outpost: Blackout,Skills,Save log,Contact') fail(room, 'slides', names);
    const at = () => p.evaluate(() => { const s = document.querySelector('.slides'); return [Math.round(s.scrollLeft / s.clientWidth), [...document.querySelectorAll('.dock button')].findIndex((x) => x.getAttribute('aria-current') === 'true')].join(); });
    const until = async (n, what) => { const want = `${n},${n}`; for (let k = 0; k < 40 && (await at()) !== want; k++) await p.waitForTimeout(100); await p.waitForTimeout(500); if ((await at()) !== want) fail(room, what, await at()); };
    await until(0, 'first slide');
    await p.locator('.hi [data-slide]').click(); await until(1, 'View projects');
    await p.locator('.dock button').nth(2).click(); await until(2, 'dock');
    await p.keyboard.press('ArrowRight'); await until(3, 'arrow key');
    const v = await p.evaluate(() => [...document.querySelectorAll('.slide video')].map((x) => (x.paused ? 'off' : 'on')).join()); if (v !== 'off,off,on') fail(room, 'videos', v);
    if (!mobile) {
      await p.mouse.move(640, 400); await p.mouse.wheel(0, -120); await until(2, 'wheel'); await p.mouse.move(20, 780); await p.mouse.wheel(0, 120); await until(3, 'wheel beside the screen');
      await p.mouse.move(640, 300); await p.mouse.down(); await p.mouse.move(400, 300, { steps: 4 }); await p.mouse.up(); await until(4, 'drag');
      await p.locator('[data-step="1"]').click(); await until(5, 'next button');
    }
    /* step back, look, and come back to the same slide */
    const n = +(await at()).split(',')[0];
    await p.keyboard.press('Escape'); if (await p.evaluate(() => document.body.classList.contains('is-open'))) fail(room, 'Esc did not step back');
    await p.waitForTimeout(1500); await p.evaluate(() => document.querySelector('.dot').click()); await p.waitForTimeout(1700); await until(n, 'back at the laptop');
    /* no slide is cut off, on any window */
    const sizes = mobile ? [[360, 640], [390, 844], [844, 390], [768, 1024]] : [[1024, 640], [1280, 720], [1366, 768], [1536, 730], [1920, 1080], [2560, 1080]];
    for (const [w, h] of sizes) {
      await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(350);
      const cut = await p.evaluate(() => {
        const out = [], on = document.querySelector('.card--screen'), dock = document.querySelector('.dock').getBoundingClientRect(), box = document.querySelector('.slides').getBoundingClientRect();
        document.querySelectorAll('.slide').forEach((s, i) => { let t = 1e9, u = 0; const x0 = s.getBoundingClientRect().left; for (const e of s.querySelectorAll('h2,h3,p,li,a,button,video,strong')) { const r = e.getBoundingClientRect(); t = Math.min(t, r.top); u = Math.max(u, r.bottom); if (r.right > x0 + s.clientWidth + 1) out.push(`${i} wide`); } if (on && (t < box.top || u > dock.top)) out.push(`${i} tall ${Math.round(t - box.top)}..${Math.round(dock.top - u)}`); });
        if (document.documentElement.scrollWidth > innerWidth) out.push('page'); return out.join('; ');
      });
      if (cut) fail(room, `${w}x${h}`, cut);
    }
    // the plain wall behind the visitor must never be on screen: checked on every frame while
    // looking everywhere, zooming, and flying to and from the laptop, on several window shapes
    for (const [w, h] of mobile ? [[390, 844], [844, 390]] : [[1280, 800], [2200, 860], [1000, 1000]]) {
      await p.setViewportSize({ width: w, height: h });
      await p.waitForTimeout(200);
      const r = await p.evaluate(() => {
        const e = window.__rooms.engine, V = e.cam.position.constructor, bad = {}, c = document.querySelector('#c'), draw = e.renderer.render; let now = '', frames = 0;
        e.renderer.render = () => {}; c.setPointerCapture = () => {}; // step frame by frame without drawing: same result on a slow machine
        const run = (n) => {
          while (n--) {
            e.step(1 / 40); frames++; const o = e.cam.position; let k = 0;
            for (let i = 0; i <= 12; i++) for (let j = 0; j <= 8; j++) { const d = new V(i / 6 - 1, j / 4 - 1, 0.5).unproject(e.cam).sub(o).normalize(); const hit = [[-2.2, 'x'], [2.45, 'x', 1], [-2.2, 'z'], [2.42, 'z'], [0, 'y'], [3.51, 'y']].map(([v, a, open]) => ({ t: (v - o[a]) / d[a], open })).filter((q) => q.t > 0).sort((x, y) => x.t - y.t)[0]; if (!hit || hit.open) k++; }
            if (k) bad[now] = Math.max(bad[now] ?? 0, k);
          }
        };
        const drag = (dx, dy) => { const at = (type, k) => c.dispatchEvent(new PointerEvent(type, { pointerId: 9, pointerType: 'touch', clientX: 200 + dx * k, clientY: 200 + dy * k })); at('pointerdown', 0); at('pointermove', 0.5); at('pointermove', 1); at('pointercancel', 1); run(24); };
        window.__rooms.close(); now = 'stepping back'; run(56);
        for (const z of [3000, -3000]) { c.dispatchEvent(new WheelEvent('wheel', { deltaY: z, cancelable: true })); for (const [dx, dy] of [[4000, 0], [0, 4000], [-8000, 0], [0, -8000], [8000, 0], [-4000, 4000]]) { now = `zoom ${z} drag ${dx},${dy}`; drag(dx, dy); now = `laptop after ${now}`; window.__rooms.open('laptop'); run(56); window.__rooms.close(); run(50); } }
        window.__rooms.open('laptop'); run(56); e.renderer.render = draw; return { bad, frames };
      });
      if (Object.keys(r.bad).length || r.frames < 60) fail(room, `${w}x${h}`, r.frames, 'frames, outside seen:', JSON.stringify(r.bad));
    }
    console.log(room, 'done');
  } catch (e) { fail(room, e.message.split('\n')[0]); }
  await c.close();
}
const only = process.argv[2]; if (only !== 'mobile') await run(false); if (only !== 'desktop') await run(true); // in turn: two rooms at once starve each other
await b.close(); console.log(bad ? `${bad} problems` : 'all good'); process.exit(bad ? 1 : 0);
