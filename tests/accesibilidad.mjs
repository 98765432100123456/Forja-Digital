// axe-core (WCAG 2 A/AA y buenas prácticas), desbordes horizontales, errores de consola y un solo h1, en las 9 páginas.
import { chromium } from 'playwright';
import fs from 'node:fs';
import { BASE, ok, done } from './lib.mjs';

const axe = fs.readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
const PAGES = ['/', '/paginas-web', '/diseno-para-redes', '/bases-de-datos', '/seguridad-y-soporte', '/apps', '/demo-tienda', '/demo-cuentas', '/demo-visita-sanitaria', '/demo-primer-empleo', '/demo-aviso-facturacion', '/demo-precios-2027', '/plantillas-canva', '/cookies', '/reembolsos', '/privacidad', '/terminos', '/gracias', '/404'];
const b = await chromium.launch();
for (const w of [390, 1440]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce' });
  for (const path of PAGES) {
    const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    await p.goto(BASE + path, { waitUntil: 'load' }); await p.waitForTimeout(500);
    await p.addScriptTag({ content: axe });
    const v = await p.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'best-practice'] })).violations.map((x) => `${x.id} (${x.nodes.length})`));
    ok(v.length === 0, `axe ${path} a ${w}px ${v.join(', ')}`);
    const sw = await p.evaluate(() => document.documentElement.scrollWidth);
    ok(sw <= w, `sin desborde horizontal ${path} a ${w}px (${sw})`);
    ok(errs.length === 0, `sin errores de JavaScript ${path} a ${w}px ${errs.join('; ').slice(0, 160)}`);
    ok((await p.locator('h1').count()) === 1, `un solo h1 en ${path}`);
    await p.close();
  }
  await ctx.close();
}
// Celular y tableta: ningún elemento visible queda cortado por el borde de la pantalla
for (const w of [320, 360, 390, 430, 768]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 800 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  await ctx.addInitScript(() => { try { localStorage.setItem('forja:cookies', 'denied'); } catch { /* sin almacenamiento */ } });
  for (const path of PAGES) {
    const p = await ctx.newPage();
    await p.goto(BASE + path, { waitUntil: 'load' }); await p.waitForTimeout(300);
    const cut = await p.evaluate((vw) => {
      const found = [];
      for (const e of document.querySelectorAll('body *')) {
        const r = e.getBoundingClientRect();
        if (!r.width || !r.height || getComputedStyle(e).visibility === 'hidden') continue;
        if ((r.right > vw + 1 || r.left < -1) && !found.some((f) => f.contains(e))) found.push(e);
      }
      return found.map((e) => (typeof e.className === 'string' && e.className ? '.' + e.className.split(' ')[0] : e.tagName));
    }, w);
    ok(cut.length === 0, `nada cortado por el borde ${path} a ${w}px ${cut.slice(0, 5).join(', ')}`);
    await p.close();
  }
  await ctx.close();
}
await b.close();
done('accesibilidad');
