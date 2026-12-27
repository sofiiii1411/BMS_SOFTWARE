import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:4173';
const OUT_DIR = path.resolve('responsive-test-screenshots');
fs.mkdirSync(OUT_DIR, { recursive: true });

const VIEWPORTS = [
  { name: '320x568', width: 320, height: 568, shot: true },
  { name: '360x800', width: 360, height: 800, shot: false },
  { name: '375x667', width: 375, height: 667, shot: true },
  { name: '390x844', width: 390, height: 844, shot: false },
  { name: '412x915', width: 412, height: 915, shot: false },
  { name: '768x1024', width: 768, height: 1024, shot: true },
  { name: '1024x768', width: 1024, height: 768, shot: true },
  { name: '1280x720', width: 1280, height: 720, shot: true },
  { name: '1366x768', width: 1366, height: 768, shot: false },
  { name: '1920x1080', width: 1920, height: 1080, shot: true },
];

const PUBLIC_ROUTES = [
  { name: 'landing', path: '/' },
  { name: 'login', path: '/login' },
  { name: 'unauthorized', path: '/unauthorized' },
];

async function auditPage(page) {
  return await page.evaluate(() => {
    const vw = window.innerWidth;
    const sw = document.documentElement.scrollWidth;
    const overflowX = sw > vw + 1;
    const imgs = Array.from(document.querySelectorAll('img'));
    const brokenImgs = imgs.filter((img) => img.complete && img.naturalWidth === 0).map((i) => i.src);
    const header = document.querySelector('header');
    let headerOverflow = false;
    if (header) {
      const hr = header.getBoundingClientRect();
      headerOverflow = header.scrollWidth > header.clientWidth + 2 || hr.right > vw + 2;
    }
    return { vw, sw, overflowX, imgCount: imgs.length, brokenImgs, headerOverflow };
  });
}

const results = [];
const browser = await chromium.launch({ headless: true });

try {
  for (const route of PUBLIC_ROUTES) {
    for (const vp of VIEWPORTS) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await ctx.newPage();
      await page.goto(`${BASE_URL}${route.path}`, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => {});
      await page.waitForTimeout(400);
      // Dismiss OpeningSlide if present on landing page
      if (route.name === 'landing') {
        await page.mouse.click(vp.width / 2, vp.height / 2).catch(() => {});
        await page.waitForTimeout(300);
      }
      const metrics = await auditPage(page);
      const status = !metrics.overflowX && metrics.brokenImgs.length === 0 && !metrics.headerOverflow ? 'PASS' : 'FAIL';
      results.push({ route: route.path, name: route.name, viewport: vp.name, ...metrics, status });
      if (vp.shot) {
        const shotPath = path.join(OUT_DIR, `${route.name}_${vp.name}.png`);
        await page.screenshot({ path: shotPath, fullPage: false });
      }
      await ctx.close();
      console.log(`${status} | ${route.path.padEnd(14)} | ${vp.name.padEnd(10)} | sw=${metrics.sw}/${metrics.vw} | brokenImgs=${metrics.brokenImgs.length} | headerOverflow=${metrics.headerOverflow}`);
    }
  }
} finally {
  await browser.close();
}

const summary = {
  total: results.length,
  passed: results.filter((r) => r.status === 'PASS').length,
  failed: results.filter((r) => r.status === 'FAIL').length,
  results,
};
fs.writeFileSync(path.join(OUT_DIR, 'results.json'), JSON.stringify(summary, null, 2));
console.log(`\nSUMMARY: TOTAL=${summary.total} PASS=${summary.passed} FAIL=${summary.failed}`);
