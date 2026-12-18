// Cuánto subir los precios en 2027, de ejemplo (/demo-precios-2027, D31): costo del empleado con el mínimo de 2027,
// porcentaje para mantener la ganancia y el margen, caso con pérdida, precio redondeado, guardado local y datos dañados.
import { chromium } from 'playwright';
import { BASE as B, ok, done } from './lib.mjs';

const KEY = 'forja:demo-precios-2027:v1';
const b = await chromium.launch();
for (const w of [390, 1280]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 860 }, reducedMotion: 'reduce' });
  await ctx.addInitScript(() => { try { localStorage.setItem('forja:cookies', 'denied'); } catch { /* sin almacenamiento */ } });
  await ctx.route(/wa\.me|whatsapp/, (r) => r.fulfill({ status: 200, body: 'wa' }));
  const p = await ctx.newPage();
  const logs = [];
  p.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && logs.push(m.text()));
  p.on('pageerror', (e) => logs.push(e.message));
  await p.goto(B + '/demo-precios-2027', { waitUntil: 'load' }); await p.waitForTimeout(500);

  const html = await (await fetch(B + '/demo-precios-2027')).text();
  ok(html.includes('Ejemplo ilustrativo') && html.includes('No es asesoría contable') && html.includes('$1.927.746'), `${w}px: HTML prerenderizado con el aviso y el mínimo de 2027`);
  ok(/noindex/.test(html), `${w}px: la demo no se indexa en buscadores`);
  ok(logs.length === 0, `${w}px: sin errores de hidratación ni de consola ${logs.join(' | ').slice(0, 160)}`);

  const res = p.locator('.precios__resultado');
  const titulo = async () => (await res.locator('.visita__nivel-titulo').textContent()).trim();
  const caja = (name) => p.getByRole('textbox', { name, exact: true });
  ok(/Escribe tus ventas/.test(await res.textContent()), `${w}px: estado vacío honesto`);

  // Montos con formato y sin letras
  await caja('Ventas del mes').fill('abc18000000');
  ok((await caja('Ventas del mes').inputValue()) === '18.000.000', `${w}px: el monto se escribe con puntos y sin letras`);
  ok(/Escribe tus ventas/.test(await res.textContent()), `${w}px: sin gastos todavía no calcula`);

  // Ejemplo completo a mano
  await caja('Mercancía e insumos').fill('11500000');
  await caja('Arriendo del local').fill('1800000');
  await caja('Servicios públicos').fill('650000');
  await caja('Otros gastos').fill('400000');
  await p.getByLabel('Empleados con salario mínimo').selectOption('1');
  ok(/\$3\.273\.624/.test(await p.locator('.empleo__form').textContent()) && /\$2\.951\.944/.test(await p.locator('.empleo__form').textContent()), `${w}px: muestra el costo del empleado en 2027 y 2026 pagando aportes`);
  ok((await titulo()) === 'Sube tus precios un 7,0%', `${w}px: el ejemplo pide subir 7,0% (${await titulo()})`);
  ok(/\$698\.056/.test(await res.textContent()), `${w}px: dice que sigue ganando lo mismo`);
  ok(/\$17\.301\.944/.test(await res.textContent()) && /\$18\.570\.724/.test(await res.textContent()), `${w}px: muestra cuánto suben los gastos`);
  ok(/\+\$321\.680/.test(await p.locator('[data-linea="nomina"]').textContent()), `${w}px: desglosa lo que sube la nómina`);
  ok(/7,3%/.test(await res.locator('.factura__nota').first().textContent()), `${w}px: explica cuánto subir para mantener el margen`);

  // Precio de un producto, redondeado hacia arriba
  await caja('Precio actual de un producto').fill('2500');
  ok(/\$2\.700/.test(await p.locator('[data-nuevo-precio]').textContent()), `${w}px: $2.500 pasa a $2.700`);
  await caja('Precio actual de un producto').fill('1000');
  ok(/\$1\.100/.test(await p.locator('[data-nuevo-precio]').textContent()), `${w}px: $1.000 pasa a $1.100 (redondeo a $50)`);

  // Exonerado de aportes
  await p.getByRole('radio', { name: 'No, estoy exonerado', exact: true }).check();
  ok(/\$3\.013\.378/.test(await p.locator('.empleo__form').textContent()), `${w}px: exonerado, el empleado cuesta $3.013.378`);

  // Porcentajes editables
  await caja('Inflación esperada').fill('5.5');
  ok((await caja('Inflación esperada').inputValue()) === '5,5', `${w}px: el porcentaje acepta punto y lo muestra con coma`);
  await caja('Inflación esperada').fill('6,6');

  // Ya pierde plata
  await caja('Ventas del mes').fill('10000000');
  ok((await titulo()) === 'Hoy tus gastos ya pasan tus ventas' && /para no perder/.test(await res.textContent()), `${w}px: si ya pierde, lo dice y no promete margen`);
  await caja('Ventas del mes').fill('18000000');

  // Se guarda en el navegador
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(400);
  ok((await caja('Ventas del mes').inputValue()) === '18.000.000' && (await p.getByRole('radio', { name: 'No, estoy exonerado', exact: true }).isChecked()), `${w}px: al recargar siguen los datos`);

  // Ejemplo y borrar
  await p.getByRole('button', { name: 'Borrar todo' }).click();
  ok(/Escribe tus ventas/.test(await res.textContent()), `${w}px: borrar todo vuelve al inicio`);
  await p.getByRole('button', { name: 'Ver un ejemplo' }).click();
  ok((await titulo()) === 'Sube tus precios un 7,0%' && /\$2\.700/.test(await res.textContent()), `${w}px: el ejemplo da 7,0% y el precio de muestra`);

  const sw = await p.evaluate(() => document.documentElement.scrollWidth);
  ok(sw <= w, `${w}px: sin desborde horizontal (${sw})`);

  // Datos dañados
  await p.evaluate((k) => localStorage.setItem(k, '{"ventas":12,"mercancia":"<b>9</b>","empleados":99,"aportes":"tal vez","inflacion":"abc","ipc":"4,5"}'), KEY);
  logs.length = 0;
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(400);
  ok((await caja('Ventas del mes').inputValue()) === '' && (await caja('Mercancía e insumos').inputValue()) === '9'
    && (await p.getByLabel('Empleados con salario mínimo').inputValue()) === '0' && (await caja('Inflación esperada').inputValue()) === '6,6'
    && (await caja('Aumento del arriendo').inputValue()) === '4,5' && logs.length === 0, `${w}px: limpia datos guardados inválidos sin errores`);
  await ctx.close();
}
await b.close();
done('precios 2027');
