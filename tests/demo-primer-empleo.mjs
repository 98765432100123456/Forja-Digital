// Hoja de vida de ejemplo para primer empleo (/demo-primer-empleo, D29): formulario, consejos, vista previa,
// enlaces seguros, PDF por impresión, guardado local y datos dañados.
import { chromium } from 'playwright';
import { BASE as B, ok, done } from './lib.mjs';

const KEY = 'forja:demo-primer-empleo:v1';
const b = await chromium.launch();
for (const w of [390, 1280]) {
  const ctx = await b.newContext({ viewport: { width: w, height: 860 }, reducedMotion: 'reduce' });
  await ctx.addInitScript(() => {
    try { localStorage.setItem('forja:cookies', 'denied'); } catch { /* sin almacenamiento */ }
    window.__impresiones = 0;
    window.print = () => { window.__impresiones += 1; };
  });
  await ctx.route(/wa\.me|whatsapp/, (r) => r.fulfill({ status: 200, body: 'wa' }));
  const p = await ctx.newPage();
  const logs = [];
  p.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && logs.push(m.text()));
  p.on('pageerror', (e) => logs.push(e.message));
  await p.goto(B + '/demo-primer-empleo', { waitUntil: 'load' }); await p.waitForTimeout(500);

  const html = await (await fetch(B + '/demo-primer-empleo')).text();
  ok(html.includes('Ejemplo ilustrativo') && html.includes('sin experiencia laboral') && html.includes('no se envía a ningún lado'), `${w}px: HTML prerenderizado con el aviso y el título`);
  ok(/noindex/.test(html), `${w}px: la demo no se indexa en buscadores`);
  ok(logs.length === 0, `${w}px: sin errores de hidratación ni de consola ${logs.join(' | ').slice(0, 160)}`);

  const cv = p.locator('.cv');
  const puntaje = async () => (await p.locator('.empleo__puntaje').textContent()).trim();
  ok(/Llena el formulario/.test(await cv.textContent()) && (await puntaje()).startsWith('0 de 7'), `${w}px: estado vacío honesto y 0 de 7`);
  ok(await p.getByRole('button', { name: 'Descargar en PDF' }).isDisabled(), `${w}px: sin nombre no deja descargar`);

  // Datos y correo con error claro
  await p.getByLabel('Nombre completo').fill('Andrés <b>Ruiz</b>');
  await p.getByLabel('Correo').fill('andres.correo');
  ok(/le falta la @/.test(await p.locator('.empleo__form').textContent()) && (await p.getByLabel('Correo').getAttribute('aria-invalid')) === 'true', `${w}px: el correo mal escrito dice cómo arreglarlo`);
  await p.getByLabel('Correo').fill('andres@ejemplo.com');
  ok((await p.getByLabel('Correo').getAttribute('aria-invalid')) === 'false' && (await puntaje()).startsWith('1 de 7'), `${w}px: con nombre y correo va 1 de 7`);
  ok((await p.locator('main b').count()) === 0 && (await cv.locator('.cv__nombre').textContent()) === 'Andrés <b>Ruiz</b>', `${w}px: lo escrito no se interpreta como HTML`);

  // Proyecto con enlace inseguro y luego seguro
  const p1 = p.locator('[data-proyecto="1"]');
  await p1.getByLabel('Nombre del proyecto').fill('App de turnos');
  await p1.getByLabel('Qué hiciste').fill('Programé una app para pedir turnos en la biblioteca');
  await p1.getByLabel('Qué cambió gracias a eso').fill('La fila bajó de 30 a 10 minutos');
  await p1.getByLabel(/Enlace/).fill('javascript:alert(1)');
  ok((await cv.locator('a').count()) === 0, `${w}px: un enlace que no es https no se vuelve enlace`);
  await p1.getByLabel(/Enlace/).fill('https://github.com/ejemplo/turnos');
  ok((await cv.locator('a[href="https://github.com/ejemplo/turnos"][rel="noopener noreferrer"]').count()) === 1, `${w}px: el enlace https aparece en la hoja`);
  ok(/Resultado: La fila bajó de 30 a 10 minutos/.test(await cv.textContent()), `${w}px: la vista previa muestra el resultado`);

  // Agregar y quitar proyectos (máximo 4)
  const agregar = p.getByRole('button', { name: 'Agregar otro proyecto' });
  for (let i = 0; i < 3; i++) await agregar.click();
  ok((await p.locator('.empleo__proyecto').count()) === 4 && (await agregar.isDisabled()), `${w}px: deja hasta 4 proyectos`);
  await p.getByRole('button', { name: 'Quitar el proyecto 4' }).click();
  await p.getByRole('button', { name: 'Quitar el proyecto 3' }).click();
  ok((await p.locator('.empleo__proyecto').count()) === 2, `${w}px: quitar un proyecto lo saca del formulario`);

  // Habilidades
  await p.getByLabel(/Habilidades/).fill('Python, Excel, soporte técnico, trabajo en equipo, Git');
  ok((await cv.locator('.cv__habilidades li').count()) === 5, `${w}px: las habilidades separadas por coma salen como lista`);

  // PDF por impresión
  await p.getByRole('button', { name: 'Descargar en PDF' }).click();
  ok((await p.evaluate(() => window.__impresiones)) === 1, `${w}px: Descargar en PDF abre la impresión del navegador`);

  // Se guarda en el navegador
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(400);
  ok((await p.getByLabel('Nombre completo').inputValue()) === 'Andrés <b>Ruiz</b>' && (await p.locator('.empleo__proyecto').count()) === 2, `${w}px: al recargar sigue lo escrito`);

  // Ejemplo lleno: todos los consejos listos
  await p.getByRole('button', { name: 'Ver un ejemplo lleno' }).click();
  ok((await puntaje()).startsWith('7 de 7') && (await cv.locator('.cv__proyectos li').count()) === 3, `${w}px: el ejemplo queda 7 de 7 con 3 proyectos`);

  // Empezar de nuevo pide confirmación
  await p.getByRole('button', { name: 'Empezar de nuevo' }).click();
  ok((await puntaje()).startsWith('7 de 7'), `${w}px: el primer clic no borra nada`);
  await p.getByRole('button', { name: 'Sí, borrar todo' }).click();
  ok((await puntaje()).startsWith('0 de 7') && (await p.getByLabel('Nombre completo').inputValue()) === '', `${w}px: con la confirmación queda en blanco`);

  const sw = await p.evaluate(() => document.documentElement.scrollWidth);
  ok(sw <= w, `${w}px: sin desborde horizontal (${sw})`);

  // Impresión: solo la hoja de vida se ve
  await p.getByRole('button', { name: 'Ver un ejemplo lleno' }).click();
  await p.emulateMedia({ media: 'print' });
  const visibles = await p.evaluate(() => ({
    cv: getComputedStyle(document.querySelector('.cv')).visibility,
    form: getComputedStyle(document.querySelector('.empleo__form')).visibility,
    titulo: getComputedStyle(document.querySelector('h1')).visibility,
  }));
  ok(visibles.cv === 'visible' && visibles.form === 'hidden' && visibles.titulo === 'hidden', `${w}px: al imprimir solo se ve la hoja de vida`);
  await p.emulateMedia({ media: 'screen' });

  // Datos dañados en el navegador: se ignoran o se limpian sin romper la página
  await p.evaluate((k) => localStorage.setItem(k, '{"nombre":7,"proyectos":[null,{"titulo":"X","tipo":"<script>","enlace":"javascript:1"}],"correo":["a"]}'), KEY);
  logs.length = 0;
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(400);
  ok((await p.getByLabel('Nombre completo').inputValue()) === '' && (await p.locator('.empleo__proyecto').count()) === 1 && (await cv.locator('a').count()) === 0 && logs.length === 0, `${w}px: limpia datos guardados inválidos sin errores`);
  await ctx.close();
}
await b.close();
done('primer empleo');
