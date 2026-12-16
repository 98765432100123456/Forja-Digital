// Cuentas del día de ejemplo (/demo-cuentas, D27): ventas, gastos, fiado, cierre de caja, guardado local y WhatsApp.
import { chromium } from 'playwright';
import { BASE as B, ok, done } from './lib.mjs';

const KEY = 'forja:demo-cuentas:v1';
const b = await chromium.launch();
for (const w of [390, 1280]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 860 }, reducedMotion: 'reduce' });
  await ctx.addInitScript(() => { try { localStorage.setItem('forja:cookies', 'denied'); } catch { /* sin almacenamiento */ } });
  await ctx.route(/wa\.me|whatsapp/, (r) => r.fulfill({ status: 200, body: 'wa' }));
  const p = await ctx.newPage();
  const logs = [];
  p.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && logs.push(m.text()));
  p.on('pageerror', (e) => logs.push(e.message));
  await p.goto(B + '/demo-cuentas', { waitUntil: 'load' }); await p.waitForTimeout(500);

  const html = await (await fetch(B + '/demo-cuentas')).text();
  ok(html.includes('Ejemplo ilustrativo') && html.includes('Cuentas del día') && html.includes('Cierre de caja'), `${w}px: HTML prerenderizado con el aviso, el título y el cierre`);
  ok(/noindex/.test(html), `${w}px: la demo no se indexa en buscadores`);
  ok(logs.length === 0, `${w}px: sin errores de hidratación ni de consola ${logs.join(' | ').slice(0, 160)}`);
  ok(/Todavía no hay movimientos/.test(await p.locator('.cuentas__lista').textContent()), `${w}px: estado vacío honesto`);

  const valor = async (t) => (await p.locator('.cuentas__resumen div').filter({ has: p.locator('dt', { hasText: new RegExp(`^${t}$`) }) }).locator('dd').textContent()).trim();
  const form = p.locator('.cuentas__form');
  const anotar = (t) => form.getByRole('button', { name: t }).click();

  // Sin valor: explica qué falta
  await anotar('Anotar venta');
  ok(/mayor que cero/.test(await form.textContent()) && (await form.locator('[aria-invalid="true"]').count()) === 1, `${w}px: sin valor pide escribirlo`);

  // Venta rápida
  await form.getByRole('button', { name: /^Brownie/ }).click();
  ok((await form.getByLabel('Valor en pesos').inputValue()) === '6.500', `${w}px: la venta rápida llena el valor`);
  await anotar('Anotar venta');
  ok((await p.locator('.movimiento').count()) === 1 && (await valor('Ventas')) === '$6.500', `${w}px: la venta queda anotada y suma $6.500`);

  // Fiado: exige el nombre y no interpreta HTML
  await form.getByLabel('Valor en pesos').fill('$17.000');
  await form.getByRole('radio', { name: 'Fiado (me paga después)' }).check();
  await anotar('Anotar venta');
  ok(/a quién cobrarle/.test(await form.textContent()), `${w}px: el fiado pide el nombre`);
  await form.getByLabel('¿A quién le fiaste?').fill('Ana <b>x</b> & #1');
  await anotar('Anotar venta');
  ok((await valor('Fiado por cobrar')) === '$17.000', `${w}px: el fiado por cobrar es $17.000`);
  ok((await p.locator('main b').count()) === 0, `${w}px: lo escrito no se interpreta como HTML`);
  const cobro = p.locator('.fiado a[href^="https://wa.me/?text="]');
  const textoCobro = decodeURIComponent(new URL(await cobro.getAttribute('href')).searchParams.get('text') || '');
  ok(textoCobro.includes('Ana <b>x</b> & #1') && textoCobro.includes('$17.000'), `${w}px: el cobro por WhatsApp lleva nombre y valor sin romper el enlace`);
  ok((await cobro.getAttribute('data-no-lead')) !== null, `${w}px: el cobro no se mide como contacto con Forja`);

  // Gasto
  await form.getByRole('radio', { name: 'Gasté' }).check();
  await form.getByLabel('Valor en pesos').fill('2000');
  await form.getByLabel('¿En qué?').selectOption('Empaques');
  await anotar('Anotar gasto');
  ok((await valor('Gastos')) === '$2.000' && (await valor('Quedan')) === '$21.500', `${w}px: el gasto resta y quedan $21.500`);

  // Pago del fiado y cierre de caja
  await p.getByRole('button', { name: 'Ana <b>x</b> & #1 pagó en efectivo' }).click();
  ok((await valor('Fiado por cobrar')) === '$0' && /Nadie te debe/.test(await p.locator('.cuentas__lateral').textContent()), `${w}px: al pagar el fiado queda en cero`);
  await p.getByLabel('Base con la que abriste').fill('10.000');
  ok(/\$31\.500/.test(await p.locator('.cuentas__caja .pedido__total').textContent()), `${w}px: efectivo esperado $31.500 (base + efectivo - gastos)`);
  await p.getByLabel('Efectivo que contaste').fill('31.500');
  ok(/La caja cuadra/.test(await p.locator('.cuentas__diferencia').textContent()), `${w}px: la caja cuadra`);
  await p.getByLabel('Efectivo que contaste').fill('30000');
  ok(/Faltan \$1\.500/.test(await p.locator('.cuentas__diferencia').textContent()), `${w}px: avisa que faltan $1.500`);

  // Se guarda en el navegador
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(400);
  ok((await p.locator('.movimiento').count()) === 4 && (await valor('Quedan')) === '$21.500', `${w}px: al recargar siguen los 4 movimientos`);

  // Borrar un movimiento
  await p.getByRole('button', { name: /^Borrar Empaques/ }).click();
  ok((await valor('Gastos')) === '$0', `${w}px: borrar el gasto lo quita de la cuenta`);
  const borrar = await p.locator('.movimiento__borrar').first().boundingBox();
  ok(borrar && borrar.height >= 44 && borrar.width >= 44, `${w}px: el botón Borrar mide al menos 44 px`);

  // Día de ejemplo y resumen
  await p.getByRole('button', { name: 'Cargar un día de ejemplo' }).click();
  ok((await valor('Ventas')) === '$149.000' && (await valor('Gastos')) === '$52.000' && (await valor('Quedan')) === '$97.000' && (await valor('Fiado por cobrar')) === '$28.000', `${w}px: el día de ejemplo suma bien`);
  ok(/\$23\.000/.test(await p.locator('.cuentas__caja .pedido__total').textContent()) && /\$96\.000/.test(await p.locator('.cuentas__caja').textContent()), `${w}px: caja de ejemplo: $23.000 en efectivo y $96.000 por transferencias`);
  const resumen = decodeURIComponent(new URL(await p.locator('a', { hasText: 'Enviar el resumen por WhatsApp' }).getAttribute('href')).searchParams.get('text') || '');
  ok(resumen.includes('Ventas: $149.000') && resumen.includes('• Doña Marta: $11.000') && resumen.includes('debe haber en la caja: $23.000'), `${w}px: el resumen por WhatsApp lleva ventas, fiado y caja`);

  // Empezar en cero pide confirmación
  await p.getByRole('button', { name: 'Empezar en cero' }).click();
  ok((await valor('Ventas')) === '$149.000', `${w}px: el primer clic no borra nada`);
  await p.getByRole('button', { name: 'Sí, borrar todo' }).click();
  ok((await valor('Ventas')) === '$0' && (await p.locator('.movimiento').count()) === 0, `${w}px: con la confirmación queda en cero`);

  const sw = await p.evaluate(() => document.documentElement.scrollWidth);
  ok(sw <= w, `${w}px: sin desborde horizontal (${sw})`);

  // Datos dañados en el navegador: se ignoran sin romper la página
  await p.evaluate((k) => localStorage.setItem(k, '{"movimientos":[{"tipo":"venta","monto":"x"},null,{"tipo":"robo"}],"base":5}'), KEY);
  logs.length = 0;
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(400);
  ok((await p.locator('.movimiento').count()) === 0 && logs.length === 0, `${w}px: ignora datos guardados inválidos sin errores`);
  await ctx.close();
}
await b.close();
done('cuentas del día');
