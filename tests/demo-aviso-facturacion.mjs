// Aviso de facturación electrónica de ejemplo (/demo-aviso-facturacion, D30): topes de 2026, porcentajes,
// proyección, condiciones que obligan, guardado local y datos dañados.
import { chromium } from 'playwright';
import { BASE as B, ok, done } from './lib.mjs';

const KEY = 'forja:demo-facturacion:v1';
const b = await chromium.launch();
for (const w of [390, 1280]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 860 }, reducedMotion: 'reduce' });
  await ctx.addInitScript(() => { try { localStorage.setItem('forja:cookies', 'denied'); } catch { /* sin almacenamiento */ } });
  await ctx.route(/wa\.me|whatsapp/, (r) => r.fulfill({ status: 200, body: 'wa' }));
  const p = await ctx.newPage();
  const logs = [];
  p.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && logs.push(m.text()));
  p.on('pageerror', (e) => logs.push(e.message));
  await p.goto(B + '/demo-aviso-facturacion', { waitUntil: 'load' }); await p.waitForTimeout(500);

  const html = await (await fetch(B + '/demo-aviso-facturacion')).text();
  ok(html.includes('Ejemplo ilustrativo') && html.includes('No es asesoría tributaria') && html.includes('$183.309.000'), `${w}px: HTML prerenderizado con el aviso y el tope de 2026`);
  ok(/noindex/.test(html), `${w}px: la demo no se indexa en buscadores`);
  ok(logs.length === 0, `${w}px: sin errores de hidratación ni de consola ${logs.join(' | ').slice(0, 160)}`);

  const res = p.locator('.factura__resultado');
  const titulo = async () => (await res.locator('.visita__nivel-titulo').textContent()).trim();
  const medida = (id) => p.locator(`[data-medida="${id}"]`);
  ok(/Escribe tus montos/.test(await res.textContent()), `${w}px: estado vacío honesto`);

  // El campo de monto da formato y descarta letras
  await p.getByRole('textbox', { name: 'Ventas de 2026 hasta ahora' }).fill('abc50000000');
  ok((await p.getByRole('textbox', { name: 'Ventas de 2026 hasta ahora' }).inputValue()) === '50.000.000', `${w}px: el monto se escribe con puntos y sin letras`);
  ok(/27%/.test(await medida('ventas2026').textContent()) && (await titulo()) === 'Por ahora sigues como no responsable de IVA', `${w}px: $50 millones son 27% y sigue como no responsable`);

  // Cerca: 80% o más
  await p.getByRole('textbox', { name: 'Ventas de 2026 hasta ahora' }).fill('150000000');
  await p.getByLabel('Esas ventas van hasta').selectOption('11');
  ok(/82%/.test(await medida('ventas2026').textContent()) && (await titulo()) === 'Estás cerca del tope', `${w}px: $150 millones son 82% y avisa que está cerca`);
  ok(/\$163\.636\.364/.test(await p.locator('.factura__proyeccion').textContent()), `${w}px: proyecta el cierre del año a ese ritmo`);

  // Proyección que pasa el tope aunque hoy esté lejos
  await p.getByRole('textbox', { name: 'Ventas de 2026 hasta ahora' }).fill('100000000');
  await p.getByLabel('Esas ventas van hasta').selectOption('5');
  ok((await titulo()) === 'Estás cerca del tope' && /por encima del tope/.test(await p.locator('.factura__proyeccion').textContent()), `${w}px: al ritmo de mayo pasaría el tope y avisa`);

  // Pasa el tope
  await p.getByRole('textbox', { name: 'Ventas de 2026 hasta ahora' }).fill('183309000');
  ok((await titulo()) === 'Ya te toca facturar electrónicamente' && /100%/.test(await medida('ventas2026').textContent()), `${w}px: en el tope exacto ya le toca facturar`);
  ok(/servicio gratuito/.test(await res.textContent()), `${w}px: muestra qué hacer`);

  // Una condición sola también obliga
  await p.getByRole('textbox', { name: 'Ventas de 2026 hasta ahora' }).fill('1000000');
  await p.getByRole('radio', { name: 'Más de uno' }).check();
  ok((await titulo()) === 'Ya te toca facturar electrónicamente' && /más de un local/.test(await res.textContent()), `${w}px: tener más de un local también obliga`);
  await p.getByRole('radio', { name: 'Uno o ninguno' }).check();

  // Régimen Simple
  await p.getByRole('group', { name: '¿Estás en el Régimen Simple de Tributación?' }).getByRole('radio', { name: 'Sí', exact: true }).check();
  ok(/En el Régimen Simple ya debes facturar/.test(await res.textContent()), `${w}px: explica el caso del Régimen Simple`);

  // Se guarda en el navegador
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(400);
  ok((await p.getByRole('textbox', { name: 'Ventas de 2026 hasta ahora' }).inputValue()) === '1.000.000' && /En el Régimen Simple/.test(await res.textContent()), `${w}px: al recargar siguen los datos`);

  // Ejemplo y borrar
  await p.getByRole('button', { name: 'Ver un ejemplo' }).click();
  ok((await titulo()) === 'Estás cerca del tope', `${w}px: el ejemplo queda cerca del tope`);
  await p.getByRole('button', { name: 'Borrar todo' }).click();
  ok(/Escribe tus montos/.test(await res.textContent()), `${w}px: borrar todo vuelve al inicio`);

  const sw = await p.evaluate(() => document.documentElement.scrollWidth);
  ok(sw <= w, `${w}px: sin desborde horizontal (${sw})`);

  // Datos dañados
  await p.evaluate((k) => localStorage.setItem(k, '{"ventas2026":12,"mes":40,"establecimientos":"<b>x</b>","simple":"tal vez","contrato":"99x"}'), KEY);
  logs.length = 0;
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(400);
  ok((await p.getByRole('textbox', { name: 'Ventas de 2026 hasta ahora' }).inputValue()) === '' && (await p.getByRole('textbox', { name: 'Contrato más grande de 2026' }).inputValue()) === '99' && logs.length === 0, `${w}px: limpia datos guardados inválidos sin errores`);
  await ctx.close();
}
await b.close();
done('aviso de facturación');
