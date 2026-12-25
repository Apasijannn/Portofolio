// Screenshot helper for QA/docs. Uses the locally installed Chrome (playwright-core, no download).
// usage: node scripts/shoot.mjs <out.png> <width> <height> <url> [js-to-run-after-load] [waitMs]
import { chromium } from 'playwright-core';

const [out, w, h, url, js = '', waitMs = '3500'] = process.argv.slice(2);
const browser = await chromium.launch({
  channel: 'chrome',
  headless: process.env.HEADFUL ? false : true,
  args: ['--ignore-gpu-blocklist', '--window-position=-2400,0'],
});
const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1, isMobile: !!process.env.MOBILE, hasTouch: !!process.env.MOBILE });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text()}`); });
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
await page.goto(url, { waitUntil: 'load', timeout: 60000 });
await page.waitForTimeout(+waitMs);
if (js) {
  const r = await page.evaluate(js);
  if (r !== undefined) console.log('eval:', typeof r === 'string' ? r : JSON.stringify(r));
  await page.waitForTimeout(+waitMs);
}
await page.screenshot({ path: out, timeout: 90000 });
console.log(errors.length ? errors.join('\n') : 'no console errors');
await browser.close();
