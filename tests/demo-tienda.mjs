// Tienda de ejemplo (/demo-tienda, D26): catálogo, pedido, validación, llave Bre-B y enlace de WhatsApp.
import { chromium } from 'playwright';
import { BASE as B, ok, done } from './lib.mjs';

const b = await chromium.launch();
for (const w of [390, 1280]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 860 }, permissions: ['clipboard-read', 'clipboard-write'], reducedMotion: 'reduce' });
  await ctx.addInitScript(() => { try { localStorage.setItem('forja:cookies', 'denied'); } catch { /* sin almacenamiento */ } });
  await ctx.route(/wa\.me|whatsapp/, (r) => r.fulfill({ status: 200, body: 'wa' }));
  const p = await ctx.newPage();
  const logs = [];
  p.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && logs.push(m.text()));
  p.on('pageerror', (e) => logs.push(e.message));
  await p.goto(B + '/demo-tienda', { waitUntil: 'load' }); await p.waitForTimeout(500);

  const html = await (await fetch(B + '/demo-tienda')).text();
  ok(html.includes('Ejemplo ilustrativo') && html.includes('Brownie'), `${w}px: HTML prerenderizado con el aviso y el catálogo`);
  ok(/noindex/.test(html), `${w}px: la demo no se indexa en buscadores`);
  ok(logs.length === 0, `${w}px: sin errores de hidratación ni de consola ${logs.join(' | ').slice(0, 160)}`);

  // Pedido vacío: el botón explica qué falta y no abre WhatsApp
  const pedido = p.locator('#pedido');
  ok((await pedido.locator('a[href^="https://wa.me/"]').count()) === 0, `${w}px: sin productos no hay enlace de pedido`);
  await pedido.getByRole('button', { name: /Enviar pedido/ }).click();
  ok(/Agrega al menos un producto/.test(await pedido.textContent()), `${w}px: pide agregar un producto`);

  // Filtro y cantidades
  await p.getByRole('button', { name: 'Postres', exact: true }).click();
  ok((await p.locator('.producto').count()) === 3, `${w}px: el filtro Postres deja 3 productos`);
  const mas = p.getByRole('button', { name: 'Agregar uno de Brownie' });
  await mas.click(); await mas.click();
  await p.getByRole('button', { name: 'Todo', exact: true }).click();
  await p.getByRole('button', { name: 'Agregar uno de Café de origen' }).click();
  ok(/2 × Brownie/.test(await pedido.textContent()), `${w}px: el pedido lista 2 brownies`);
  ok(/\$47\.000/.test(await pedido.locator('.pedido__total').textContent()), `${w}px: total con domicilio $47.000`);

  // Domicilio sin barrio: pide el barrio
  await pedido.getByRole('button', { name: /Enviar pedido/ }).click();
  ok((await pedido.locator('[aria-invalid="true"]').count()) === 1, `${w}px: marca el barrio que falta`);
  await pedido.getByLabel('Barrio y dirección').fill('Chapinero <b>x</b> & #1');
  const href = await pedido.locator('a[href^="https://wa.me/573133818294"]').getAttribute('href');
  const texto = decodeURIComponent(new URL(href).searchParams.get('text') || '');
  ok(texto.includes('2 × Brownie: $13.000') && texto.includes('Total: $47.000') && texto.includes('Chapinero <b>x</b> & #1'), `${w}px: el mensaje lleva productos, total y barrio sin romper el enlace`);
  ok((await pedido.locator('b').count()) === 0, `${w}px: lo escrito no se interpreta como HTML`);

  // Recoger: quita el domicilio del total
  await pedido.getByRole('radio', { name: 'Paso a recogerlo' }).check();
  ok(/\$41\.000/.test(await pedido.locator('.pedido__total').textContent()), `${w}px: al recoger el total baja a $41.000`);

  // Llave Bre-B
  await pedido.getByRole('button', { name: 'Copiar llave' }).click(); await p.waitForTimeout(200);
  ok(/Llave copiada|cópiala a mano/.test(await pedido.locator('.llave__nota').textContent()), `${w}px: copiar la llave avisa el resultado`);

  const sw = await p.evaluate(() => document.documentElement.scrollWidth);
  ok(sw <= w, `${w}px: sin desborde horizontal (${sw})`);
  await ctx.close();
}
await b.close();
done('tienda de ejemplo');
