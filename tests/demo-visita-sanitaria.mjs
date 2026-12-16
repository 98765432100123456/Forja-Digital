// Autoevaluación de ejemplo para la visita sanitaria (/demo-visita-sanitaria, D28): puntaje, puntos críticos, plan,
// vencimiento del certificado médico, guardado local y plan por WhatsApp.
import { chromium } from 'playwright';
import { BASE as B, ok, done } from './lib.mjs';

const KEY = 'forja:demo-visita:v1';
const TOTAL = 18;
const b = await chromium.launch();
for (const w of [390, 1280]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 860 }, reducedMotion: 'reduce' });
  await ctx.addInitScript(() => { try { localStorage.setItem('forja:cookies', 'denied'); } catch { /* sin almacenamiento */ } });
  await ctx.route(/wa\.me|whatsapp/, (r) => r.fulfill({ status: 200, body: 'wa' }));
  const p = await ctx.newPage();
  const logs = [];
  p.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && logs.push(m.text()));
  p.on('pageerror', (e) => logs.push(e.message));
  await p.goto(B + '/demo-visita-sanitaria', { waitUntil: 'load' }); await p.waitForTimeout(500);

  const html = await (await fetch(B + '/demo-visita-sanitaria')).text();
  ok(html.includes('Ejemplo ilustrativo') && html.includes('No es una herramienta oficial') && html.includes('visita sanitaria'), `${w}px: HTML prerenderizado con el aviso y el título`);
  ok(/noindex/.test(html), `${w}px: la demo no se indexa en buscadores`);
  ok(!/\bICA\b/.test(html), `${w}px: no usa la marca de otro proyecto`);
  ok(logs.length === 0, `${w}px: sin errores de hidratación ni de consola ${logs.join(' | ').slice(0, 160)}`);
  ok((await p.locator('.visita__punto').count()) === TOTAL, `${w}px: muestra los ${TOTAL} puntos`);
  ok(/Responde los puntos/.test(await p.locator('.visita__resultado').textContent()), `${w}px: estado vacío honesto`);

  const punto = (id) => p.locator(`.visita__punto[data-punto="${id}"]`);
  const responder = (t, o) => punto(t).getByRole('radio', { name: o, exact: true }).check();
  const porcentaje = async () => (await p.locator('.visita__porcentaje').textContent()).trim();
  const nivel = async () => (await p.locator('.visita__nivel-titulo').textContent()).trim();

  // Un punto respondido: resultado parcial
  await responder('pisos', 'Cumplo');
  ok((await porcentaje()) === '100%' && /resultado parcial/.test(await p.locator('.visita__nivel').textContent()), `${w}px: con una respuesta avisa que es parcial`);

  // Todo cumple: listo para pedir la visita
  for (const r of await p.getByRole('radio', { name: 'Cumplo', exact: true }).all()) await r.check();
  ok((await porcentaje()) === '100%' && (await nivel()) === 'Listo para pedir la visita', `${w}px: todo cumple da "Listo para pedir la visita"`);
  ok((await p.locator('.visita__plan').count()) === 0, `${w}px: sin pendientes no hay plan`);
  ok((await p.getByRole('progressbar').getAttribute('aria-valuenow')) === '100', `${w}px: la barra anuncia el 100%`);

  // Un punto a medias: 17,5 de 18 = 97% y "Casi listo"
  await responder('uniforme', 'A medias');
  ok((await porcentaje()) === '97%' && (await nivel()) === 'Casi listo', `${w}px: un punto a medias da 97% y "Casi listo"`);

  // No aplica sale de la cuenta: 16,5 de 17 = 97%
  await responder('registros', 'No aplica');
  ok((await porcentaje()) === '97%' && /Respondiste 18 de 18/.test(await p.locator('.visita__progreso').textContent()), `${w}px: "No aplica" no cuenta en el porcentaje`);

  // Un punto crítico sin cumplir manda a riesgo alto aunque el porcentaje sea alto, y va primero en el plan
  await responder('agua', 'No cumplo');
  ok((await nivel()) === 'Riesgo alto' && (await porcentaje()) === '91%', `${w}px: un crítico sin cumplir da "Riesgo alto" con 91%`);
  const plan = p.locator('.visita__plan li');
  ok((await plan.count()) === 2 && /^Crítico/.test((await plan.first().textContent()).trim()) && /agua potable/.test(await plan.first().textContent()), `${w}px: el crítico va primero en el plan`);

  // Plan por WhatsApp
  const enlace = p.locator('a', { hasText: 'Enviar el plan por WhatsApp' });
  const texto = new URL(await enlace.getAttribute('href')).searchParams.get('text') || ''; // searchParams ya decodifica; el texto lleva %
  ok(texto.includes('Resultado: Riesgo alto (91% de 17 puntos)') && texto.includes('1. [Crítico]') && texto.includes('No reemplaza la visita'), `${w}px: el plan por WhatsApp lleva resultado, críticos y aviso`);
  ok((await enlace.getAttribute('data-no-lead')) !== null, `${w}px: el plan no se mide como contacto con Forja`);

  // Certificado médico vencido y por vencer
  const hace = (dias) => { const d = new Date(); d.setDate(d.getDate() - dias); return d.toISOString().slice(0, 10); };
  await p.getByLabel(/Fecha del último certificado médico/).fill(hace(400));
  ok(/Venció el/.test(await p.locator('.visita__vence').textContent()), `${w}px: avisa que el certificado venció`);
  await p.getByLabel(/Fecha del último certificado médico/).fill(hace(350));
  ok(/en \d+ días/.test(await p.locator('.visita__vence').textContent()), `${w}px: avisa cuántos días faltan cuando está por vencer`);

  // Se guarda en el navegador
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(400);
  ok((await nivel()) === 'Riesgo alto' && /en \d+ días/.test(await p.locator('.visita__vence').textContent()), `${w}px: al recargar siguen las respuestas y la fecha`);

  // Ejemplo con respuestas
  await p.getByRole('button', { name: 'Ver un ejemplo con respuestas' }).click();
  ok((await porcentaje()) === '81%' && (await nivel()) === 'Riesgo alto' && (await plan.count()) === 5, `${w}px: el ejemplo da 81%, un crítico a medias y 5 pendientes`);

  // Empezar de nuevo pide confirmación
  await p.getByRole('button', { name: 'Empezar de nuevo' }).click();
  ok((await porcentaje()) === '81%', `${w}px: el primer clic no borra nada`);
  await p.getByRole('button', { name: 'Sí, borrar mis respuestas' }).click();
  ok((await p.locator('.visita__porcentaje').count()) === 0 && /Respondiste 0 de/.test(await p.locator('.visita__progreso').textContent()), `${w}px: con la confirmación queda en cero`);

  const objetivo = await punto('pisos').getByText('No aplica').boundingBox();
  ok(objetivo && objetivo.height >= 44, `${w}px: cada respuesta mide al menos 44 px de alto`);
  const sw = await p.evaluate(() => document.documentElement.scrollWidth);
  ok(sw <= w, `${w}px: sin desborde horizontal (${sw})`);

  // Datos dañados en el navegador: se ignoran sin romper la página
  await p.evaluate((k) => localStorage.setItem(k, '{"respuestas":{"agua":"tal vez","pisos":7},"certificado":"<b>x</b>"}'), KEY);
  logs.length = 0;
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(400);
  ok(/Respondiste 0 de/.test(await p.locator('.visita__progreso').textContent()) && logs.length === 0, `${w}px: ignora datos guardados inválidos sin errores`);
  await ctx.close();
}
await b.close();
done('visita sanitaria');
