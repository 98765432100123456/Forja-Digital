import { useEffect, useId, useState } from 'react';
import { BRAND, waLink } from '../config';
import { track } from '../analytics';
import { Breadcrumbs } from '../components/Layout';
import { IconCheck, IconWhatsApp } from '../components/Icons';

/*
 * Demo de hoja de vida para primer empleo (D29 en docs/memoria/decisiones.md).
 * Para jóvenes sin experiencia laboral: la hoja de vida se arma con proyectos (de clase, propios, voluntariado) y
 * habilidades, porque la falta de experiencia es la barrera que más nombran. Todo corre en el navegador: lo escrito se
 * guarda solo en localStorage, no se envía a ningún lado y la analítica solo cuenta clics, nunca el contenido.
 * El PDF sale de la impresión del navegador (window.print) con estilos de impresión que muestran solo la hoja.
 */

type Proyecto = { titulo: string; tipo: string; que: string; resultado: string; enlace: string };
type Datos = {
  nombre: string;
  titular: string;
  ciudad: string;
  correo: string;
  telefono: string;
  perfil: string;
  proyectos: Proyecto[];
  habilidades: string;
  institucion: string;
  programa: string;
  fechas: string;
  idiomas: string;
};

const TIPOS = ['Proyecto de clase', 'Proyecto propio', 'Voluntariado', 'Trabajo independiente', 'Curso o bootcamp'];
const MAX_PROYECTOS = 4;
const PROYECTO_VACIO: Proyecto = { titulo: '', tipo: TIPOS[0], que: '', resultado: '', enlace: '' };
const VACIO: Datos = {
  nombre: '', titular: '', ciudad: '', correo: '', telefono: '', perfil: '',
  proyectos: [{ ...PROYECTO_VACIO }], habilidades: '', institucion: '', programa: '', fechas: '', idiomas: '',
};
const KEY = 'forja:demo-primer-empleo:v1';

const EJEMPLO: Datos = {
  nombre: 'Laura Gómez',
  titular: 'Estudiante de Administración, interesada en análisis de datos',
  ciudad: 'Bogotá',
  correo: 'laura.gomez@ejemplo.com',
  telefono: '',
  perfil:
    'Estudiante de sexto semestre de Administración de Empresas. Organizo datos de ventas en Excel y los convierto en tableros que ayudan a decidir. Busco mi primera práctica en un área comercial o de análisis.',
  proyectos: [
    { titulo: 'Tablero de ventas para la tienda familiar', tipo: 'Proyecto propio', que: 'Pasé las ventas del cuaderno a una hoja de cálculo y armé un tablero semanal.', resultado: 'Mi familia dejó de quedarse sin los 10 productos que más se venden.', enlace: '' },
    { titulo: 'Encuesta de satisfacción en la universidad', tipo: 'Proyecto de clase', que: 'Diseñé la encuesta, la apliqué a 120 estudiantes y presenté los resultados.', resultado: 'La cafetería cambió dos horarios con base en el informe.', enlace: '' },
    { titulo: 'Inventario del banco de alimentos del barrio', tipo: 'Voluntariado', que: 'Organicé el inventario con códigos y fechas de vencimiento.', resultado: 'Bajaron los alimentos vencidos en tres meses.', enlace: '' },
  ],
  habilidades: 'Excel (tablas dinámicas), Power BI básico, atención al cliente, presentaciones, trabajo en equipo, redacción',
  institucion: 'Universidad de ejemplo',
  programa: 'Administración de Empresas (6.º semestre)',
  fechas: '2023 – hoy',
  idiomas: 'Español nativo, inglés A2',
};

const texto = (v: unknown, max = 600) => (typeof v === 'string' ? v.slice(0, max) : '');
const correoValido = (c: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.trim());
const enlaceSeguro = (u: string) => (/^https:\/\/[^\s<>"']+\.[^\s<>"']+$/.test(u.trim()) ? u.trim() : '');
const lista = (s: string) => s.split(/[,\n]/).map((x) => x.trim()).filter(Boolean);
const tieneNumero = (s: string) => /\d/.test(s);

function leerGuardado(raw: string | null): Datos | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw) as Record<string, unknown>;
    if (!d || typeof d !== 'object') return null;
    const proyectos = Array.isArray(d.proyectos)
      ? (d.proyectos as unknown[])
          .filter((p): p is Record<string, unknown> => !!p && typeof p === 'object')
          .slice(0, MAX_PROYECTOS)
          .map((p) => ({
            titulo: texto(p.titulo, 120),
            tipo: TIPOS.includes(p.tipo as string) ? (p.tipo as string) : TIPOS[0],
            que: texto(p.que, 300),
            resultado: texto(p.resultado, 300),
            enlace: texto(p.enlace, 300),
          }))
      : [];
    return {
      nombre: texto(d.nombre, 80), titular: texto(d.titular, 120), ciudad: texto(d.ciudad, 60),
      correo: texto(d.correo, 120), telefono: texto(d.telefono, 30), perfil: texto(d.perfil, 600),
      proyectos: proyectos.length ? proyectos : [{ ...PROYECTO_VACIO }],
      habilidades: texto(d.habilidades, 600), institucion: texto(d.institucion, 120),
      programa: texto(d.programa, 120), fechas: texto(d.fechas, 40), idiomas: texto(d.idiomas, 120),
    };
  } catch {
    return null;
  }
}

type Consejo = { id: string; ok: boolean; texto: string };

export default function DemoPrimerEmpleo() {
  const uid = useId();
  const [d, setD] = useState<Datos>(VACIO);
  const [cargado, setCargado] = useState(false);
  const [confirmar, setConfirmar] = useState(false);

  useEffect(() => {
    let guardado = null;
    try { guardado = leerGuardado(localStorage.getItem(KEY)); } catch { /* sin almacenamiento */ }
    if (guardado) setD(guardado);
    setCargado(true);
  }, []);

  useEffect(() => {
    if (!cargado) return;
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* dura esta visita */ }
  }, [d, cargado]);

  const cambiar = <K extends keyof Datos>(k: K, v: Datos[K]) => setD((x) => ({ ...x, [k]: v }));
  const cambiarProyecto = (i: number, k: keyof Proyecto, v: string) =>
    setD((x) => ({ ...x, proyectos: x.proyectos.map((p, j) => (j === i ? { ...p, [k]: v } : p)) }));
  const agregarProyecto = () => setD((x) => (x.proyectos.length >= MAX_PROYECTOS ? x : { ...x, proyectos: [...x.proyectos, { ...PROYECTO_VACIO }] }));
  const quitarProyecto = (i: number) => setD((x) => ({ ...x, proyectos: x.proyectos.length > 1 ? x.proyectos.filter((_, j) => j !== i) : [{ ...PROYECTO_VACIO }] }));

  const habilidades = lista(d.habilidades);
  const proyectos = d.proyectos.filter((p) => p.titulo.trim() || p.que.trim());
  const correoMal = d.correo.trim() !== '' && !correoValido(d.correo);

  const largoPerfil = d.perfil.trim().length;
  const consejos: Consejo[] = [
    { id: 'contacto', ok: d.nombre.trim() !== '' && correoValido(d.correo), texto: 'Pon tu nombre y un correo que revises todos los días.' },
    { id: 'perfil', ok: largoPerfil >= 120 && largoPerfil <= 450, texto: 'Escribe un perfil de dos o tres líneas: qué estudias, qué sabes hacer y qué buscas.' },
    { id: 'proyectos', ok: proyectos.length >= 2, texto: 'Suma al menos dos proyectos. Cuentan los de clase, los propios y el voluntariado.' },
    { id: 'resultados', ok: proyectos.length > 0 && proyectos.every((p) => p.resultado.trim() !== ''), texto: 'Di qué cambió gracias a cada proyecto, no solo qué hiciste.' },
    { id: 'numeros', ok: proyectos.some((p) => tieneNumero(p.que + p.resultado)), texto: 'Pon un número en al menos un proyecto: personas, semanas, ventas o tiempo ahorrado.' },
    { id: 'habilidades', ok: habilidades.length >= 5, texto: 'Lista cinco habilidades o más, primero las que pide la vacante.' },
    { id: 'formacion', ok: d.institucion.trim() !== '' && d.programa.trim() !== '', texto: 'Completa tu formación: dónde y qué estudias.' },
  ];
  const listos = consejos.filter((c) => c.ok).length;
  const pendientes = consejos.filter((c) => !c.ok);

  const imprimir = () => {
    track('demo_empleo_pdf', { listos });
    window.print();
  };
  const ejemplo = () => { setD(EJEMPLO); setConfirmar(false); };
  const borrar = () => { setD(VACIO); setConfirmar(false); };
  const vacio = JSON.stringify(d) === JSON.stringify(VACIO);

  const contacto = [d.ciudad.trim(), d.correo.trim(), d.telefono.trim()].filter(Boolean);

  return (
    <>
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Apps y micro apps', href: '/apps' }, { label: 'Hoja de vida de ejemplo' }]} />

      <section className="section page demo empleo" aria-labelledby="empleo-title">
        <div className="container">
          <p className="demo__aviso">
            <strong>Ejemplo ilustrativo.</strong> Lo que escribes se guarda solo en este navegador y no se envía a ningún lado.
            No pongas tu número de documento ni tu dirección: una hoja de vida no los necesita.
          </p>

          <header className="demo__tienda">
            <h1 id="empleo-title" className="page__title">Tu primera hoja de vida, sin experiencia laboral</h1>
            <p className="demo__oficio">Muestra lo que ya hiciste: proyectos de clase, propios o de voluntariado. Al final la descargas en PDF.</p>
          </header>

          <div className="demo__layout empleo__layout">
            <form className="empleo__form" onSubmit={(e) => e.preventDefault()} noValidate>
              <fieldset className="empleo__grupo">
                <legend className="demo__h2">Tus datos</legend>
                <div className="empleo__campos">
                  <div className="field">
                    <label htmlFor={`${uid}-nombre`}>Nombre completo</label>
                    <input id={`${uid}-nombre`} value={d.nombre} maxLength={80} autoComplete="name" onChange={(e) => cambiar('nombre', e.target.value)} />
                  </div>
                  <div className="field">
                    <label htmlFor={`${uid}-titular`}>Qué estudias o qué buscas <span>(una línea)</span></label>
                    <input id={`${uid}-titular`} value={d.titular} maxLength={120} placeholder="Ej.: Estudiante de Sistemas que busca práctica en soporte" onChange={(e) => cambiar('titular', e.target.value)} />
                  </div>
                  <div className="field">
                    <label htmlFor={`${uid}-ciudad`}>Ciudad</label>
                    <input id={`${uid}-ciudad`} value={d.ciudad} maxLength={60} autoComplete="address-level2" onChange={(e) => cambiar('ciudad', e.target.value)} />
                  </div>
                  <div className="field">
                    <label htmlFor={`${uid}-correo`}>Correo</label>
                    <input
                      id={`${uid}-correo`} type="email" value={d.correo} maxLength={120} autoComplete="email"
                      aria-invalid={correoMal} aria-describedby={correoMal ? `${uid}-correo-error` : undefined}
                      onChange={(e) => cambiar('correo', e.target.value)}
                    />
                    {correoMal && <p id={`${uid}-correo-error`} className="field__error">Revisa el correo: le falta la @ o el dominio, como nombre@correo.com.</p>}
                  </div>
                  <div className="field">
                    <label htmlFor={`${uid}-telefono`}>Celular <span>(opcional)</span></label>
                    <input id={`${uid}-telefono`} type="tel" value={d.telefono} maxLength={30} autoComplete="tel" onChange={(e) => cambiar('telefono', e.target.value)} />
                  </div>
                </div>
                <div className="field empleo__perfil">
                  <label htmlFor={`${uid}-perfil`}>Perfil <span>(2 o 3 líneas)</span></label>
                  <textarea
                    id={`${uid}-perfil`} value={d.perfil} maxLength={600} rows={4} aria-describedby={`${uid}-perfil-cuenta`}
                    placeholder="Qué estudias, qué sabes hacer y qué tipo de trabajo buscas."
                    onChange={(e) => cambiar('perfil', e.target.value)}
                  />
                  <p id={`${uid}-perfil-cuenta`} className="empleo__cuenta">{d.perfil.trim().length} caracteres. Lo ideal: entre 120 y 450.</p>
                </div>
              </fieldset>

              <fieldset className="empleo__grupo">
                <legend className="demo__h2">Proyectos</legend>
                <p className="empleo__ayuda">Cuentan como experiencia. Di qué hiciste y qué cambió gracias a eso.</p>
                <ol className="empleo__proyectos">
                  {d.proyectos.map((p, i) => (
                    <li key={i} className="empleo__proyecto" data-proyecto={i + 1}>
                      <p className="empleo__h3">Proyecto {i + 1}</p>
                      <div className="empleo__campos">
                        <div className="field">
                          <label htmlFor={`${uid}-p${i}-titulo`}>Nombre del proyecto</label>
                          <input id={`${uid}-p${i}-titulo`} value={p.titulo} maxLength={120} onChange={(e) => cambiarProyecto(i, 'titulo', e.target.value)} />
                        </div>
                        <div className="field">
                          <label htmlFor={`${uid}-p${i}-tipo`}>Tipo</label>
                          <select id={`${uid}-p${i}-tipo`} value={p.tipo} onChange={(e) => cambiarProyecto(i, 'tipo', e.target.value)}>
                            {TIPOS.map((t) => <option key={t}>{t}</option>)}
                          </select>
                        </div>
                      </div>
                      <div className="field">
                        <label htmlFor={`${uid}-p${i}-que`}>Qué hiciste</label>
                        <input id={`${uid}-p${i}-que`} value={p.que} maxLength={300} placeholder="Empieza con un verbo: diseñé, organicé, programé…" onChange={(e) => cambiarProyecto(i, 'que', e.target.value)} />
                      </div>
                      <div className="field">
                        <label htmlFor={`${uid}-p${i}-resultado`}>Qué cambió gracias a eso</label>
                        <input id={`${uid}-p${i}-resultado`} value={p.resultado} maxLength={300} placeholder="Ej.: el equipo ahorró 2 horas a la semana" onChange={(e) => cambiarProyecto(i, 'resultado', e.target.value)} />
                      </div>
                      <div className="field">
                        <label htmlFor={`${uid}-p${i}-enlace`}>Enlace <span>(opcional, debe empezar por https://)</span></label>
                        <input id={`${uid}-p${i}-enlace`} type="url" value={p.enlace} maxLength={300} placeholder="https://github.com/…" onChange={(e) => cambiarProyecto(i, 'enlace', e.target.value)} />
                      </div>
                      <button type="button" className="movimiento__borrar" onClick={() => quitarProyecto(i)}>
                        Quitar el proyecto {i + 1}
                      </button>
                    </li>
                  ))}
                </ol>
                <button type="button" className="btn btn--secondary btn--sm" onClick={agregarProyecto} disabled={d.proyectos.length >= MAX_PROYECTOS}>
                  Agregar otro proyecto
                </button>
                {d.proyectos.length >= MAX_PROYECTOS && <p className="empleo__ayuda">Con cuatro basta para que quepa en una página.</p>}
              </fieldset>

              <fieldset className="empleo__grupo">
                <legend className="demo__h2">Habilidades y formación</legend>
                <div className="field">
                  <label htmlFor={`${uid}-habilidades`}>Habilidades <span>(sepáralas con comas)</span></label>
                  <textarea id={`${uid}-habilidades`} value={d.habilidades} maxLength={600} rows={3} placeholder="Excel, atención al cliente, Python básico…" onChange={(e) => cambiar('habilidades', e.target.value)} />
                </div>
                <div className="empleo__campos">
                  <div className="field">
                    <label htmlFor={`${uid}-institucion`}>Dónde estudias</label>
                    <input id={`${uid}-institucion`} value={d.institucion} maxLength={120} onChange={(e) => cambiar('institucion', e.target.value)} />
                  </div>
                  <div className="field">
                    <label htmlFor={`${uid}-programa`}>Qué estudias</label>
                    <input id={`${uid}-programa`} value={d.programa} maxLength={120} onChange={(e) => cambiar('programa', e.target.value)} />
                  </div>
                  <div className="field">
                    <label htmlFor={`${uid}-fechas`}>Años</label>
                    <input id={`${uid}-fechas`} value={d.fechas} maxLength={40} placeholder="2023 – hoy" onChange={(e) => cambiar('fechas', e.target.value)} />
                  </div>
                  <div className="field">
                    <label htmlFor={`${uid}-idiomas`}>Idiomas <span>(opcional)</span></label>
                    <input id={`${uid}-idiomas`} value={d.idiomas} maxLength={120} placeholder="Inglés B1" onChange={(e) => cambiar('idiomas', e.target.value)} />
                  </div>
                </div>
              </fieldset>
            </form>

            <div className="pedido empleo__lateral">
              <h2 className="demo__h2">Qué tan lista está</h2>
              <p className="empleo__puntaje" aria-live="polite"><strong>{listos} de {consejos.length}</strong> puntos listos</p>
              <ul className="empleo__consejos">
                {consejos.map((c) => (
                  <li key={c.id} className={c.ok ? 'empleo__consejo empleo__consejo--ok' : 'empleo__consejo'}>
                    {c.ok && <IconCheck size={16} />}
                    <span>{c.ok ? <span className="sr-only">Listo: </span> : <span className="sr-only">Pendiente: </span>}{c.texto}</span>
                  </li>
                ))}
              </ul>
              <button type="button" className="btn btn--primary btn--block btn--lg empleo__pdf" onClick={imprimir} disabled={!d.nombre.trim()}>
                Descargar en PDF
              </button>
              {!d.nombre.trim() && <p className="empleo__ayuda">Escribe tu nombre para descargarla.</p>}
              {d.nombre.trim() && pendientes.length > 0 && <p className="empleo__ayuda">Puedes descargarla ya, pero mejora si resuelves lo pendiente.</p>}
              <div className="visita__acciones">
                <button type="button" className="btn btn--secondary btn--sm" onClick={ejemplo}>Ver un ejemplo lleno</button>
                {confirmar ? (
                  <>
                    <button type="button" className="btn btn--secondary btn--sm" onClick={borrar}>Sí, borrar todo</button>
                    <button type="button" className="btn btn--quiet btn--sm" onClick={() => setConfirmar(false)}>No, dejarlo</button>
                  </>
                ) : (
                  <button type="button" className="btn btn--quiet btn--sm" onClick={() => setConfirmar(true)} disabled={vacio}>Empezar de nuevo</button>
                )}
              </div>
            </div>
          </div>

          <section className="empleo__vista" aria-labelledby="empleo-vista-title">
            <h2 id="empleo-vista-title" className="demo__h2">Así se ve tu hoja de vida</h2>
            <article className="cv" aria-label="Hoja de vida">
              <header className="cv__cabeza">
                <p className="cv__nombre">{d.nombre.trim() || 'Tu nombre'}</p>
                {d.titular.trim() && <p className="cv__titular">{d.titular}</p>}
                {contacto.length > 0 && <p className="cv__contacto">{contacto.join(' | ')}</p>}
              </header>
              {d.perfil.trim() && (
                <section className="cv__seccion">
                  <h3>Perfil</h3>
                  <p>{d.perfil}</p>
                </section>
              )}
              {proyectos.length > 0 && (
                <section className="cv__seccion">
                  <h3>Proyectos</h3>
                  <ul className="cv__proyectos">
                    {proyectos.map((p, i) => {
                      const url = enlaceSeguro(p.enlace);
                      return (
                        <li key={i}>
                          <p className="cv__proyecto">
                            <strong>{p.titulo.trim() || 'Proyecto'}</strong> <span>{p.tipo}</span>
                          </p>
                          {p.que.trim() && <p>{p.que}</p>}
                          {p.resultado.trim() && <p>Resultado: {p.resultado}</p>}
                          {url && <p className="cv__enlace"><a href={url} target="_blank" rel="noopener noreferrer">{url}</a></p>}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}
              {habilidades.length > 0 && (
                <section className="cv__seccion">
                  <h3>Habilidades</h3>
                  <ul className="cv__habilidades">{habilidades.map((h, i) => <li key={i}>{h}</li>)}</ul>
                </section>
              )}
              {(d.institucion.trim() || d.programa.trim()) && (
                <section className="cv__seccion">
                  <h3>Formación</h3>
                  <p><strong>{d.programa}</strong>{d.programa.trim() && d.institucion.trim() ? ', ' : ''}{d.institucion}{d.fechas.trim() ? ` (${d.fechas})` : ''}</p>
                  {d.idiomas.trim() && <p>Idiomas: {d.idiomas}</p>}
                </section>
              )}
              {vacio && <p className="cv__vacia">Llena el formulario y aquí aparece tu hoja de vida.</p>}
            </article>
          </section>
        </div>
      </section>

      <section className="section section--alt" aria-labelledby="kit-empleo-title">
        <div className="container demo__kit">
          <header className="section__head">
            <h2 id="kit-empleo-title">¿Quieres esta herramienta para tu colegio, universidad o fundación?</h2>
            <p>Se puede adaptar con tu marca para que tus estudiantes o beneficiarios armen su primera hoja de vida.</p>
          </header>
          <ul className="checks demo__incluye">
            <li><IconCheck size={16} /> Hoja de vida basada en proyectos y habilidades</li>
            <li><IconCheck size={16} /> Consejos que se ajustan a lo que cada persona escribe</li>
            <li><IconCheck size={16} /> Descarga en PDF de una página</li>
            <li><IconCheck size={16} /> Sin cuentas ni datos guardados en un servidor</li>
          </ul>
          <a
            className="btn btn--primary btn--lg demo__cta"
            href={waLink(`Hola ${BRAND.name}, vi la hoja de vida para primer empleo y quiero saber más`)}
            target="_blank"
            rel="noopener noreferrer"
            data-cta=""
          >
            <IconWhatsApp size={20} /> Quiero saber más
          </a>
        </div>
      </section>
    </>
  );
}
