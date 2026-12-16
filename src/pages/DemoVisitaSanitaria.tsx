import { useEffect, useId, useMemo, useState } from 'react';
import { BRAND, waLink } from '../config';
import { track } from '../analytics';
import { Breadcrumbs } from '../components/Layout';
import { IconCheck, IconWhatsApp } from '../components/Icons';

/*
 * Demo de autoevaluación antes de la visita sanitaria (D28 en docs/memoria/decisiones.md).
 * NO es una herramienta oficial ni de la Secretaría Distrital de Salud. Los puntos salen de lo que la Secretaría publica
 * para restaurantes (Ley 9 de 1979 y Resolución 2674 de 2013) y se dicen en palabras sencillas. El puntaje sigue la idea
 * del proyecto de bienestar animal de Juanes: cumple, a medias, no cumple o no aplica, con puntos críticos que bajan el
 * nivel aunque el porcentaje sea alto. Todo corre en el navegador y se guarda solo en localStorage.
 */

type Respuesta = 'cumple' | 'parcial' | 'no' | 'na';
type Punto = { id: string; texto: string; queHacer: string; critico?: boolean };
type Bloque = { id: string; titulo: string; puntos: Punto[] };

const BLOQUES: Bloque[] = [
  {
    id: 'documentos',
    titulo: 'Documentos',
    puntos: [
      { id: 'saneamiento', critico: true, texto: 'Tengo el plan de saneamiento por escrito, con limpieza y desinfección, manejo de residuos sólidos y control de plagas.', queHacer: 'Escribe los tres programas del plan de saneamiento: qué se limpia, con qué, cada cuánto y quién lo hace; cómo se sacan los residuos; y cómo se controlan las plagas.' },
      { id: 'capacitacion', texto: 'Tengo un plan de capacitación continuo, con temas, cronograma, quién la dicta y la duración.', queHacer: 'Arma un cronograma de capacitación para el año, con temas de higiene y manipulación, y guarda la lista de asistencia de cada sesión.' },
      { id: 'certificado', critico: true, texto: 'Cada persona que manipula alimentos tiene un certificado médico que dice que es apta para hacerlo.', queHacer: 'Pide el certificado médico de aptitud para manipular alimentos de cada persona que trabaja con comida y guárdalo en el local.' },
      { id: 'registros', texto: 'Anoto cuándo se limpia, se desinfecta y se hace el control de plagas.', queHacer: 'Deja en la cocina una planilla con fecha, tarea y firma de quien la hizo. Así demuestras que el plan se cumple.' },
    ],
  },
  {
    id: 'local',
    titulo: 'El local',
    puntos: [
      { id: 'pisos', texto: 'Los pisos son de material que no absorbe y se lava y desinfecta fácil.', queHacer: 'Repara grietas y cambia los pisos porosos en las zonas donde se preparan alimentos.' },
      { id: 'paredes', texto: 'Las paredes son continuas, de color claro, resistentes e impermeables.', queHacer: 'Pinta con pintura lavable de color claro y sella las uniones donde se acumula suciedad.' },
      { id: 'techos', texto: 'Los techos no acumulan suciedad, no gotean y no tienen hongos.', queHacer: 'Limpia y repara el techo de la cocina; si hay humedad, corrige la causa antes de pintar.' },
      { id: 'agua', critico: true, texto: 'Hay agua potable todo el tiempo y el local está conectado al alcantarillado.', queHacer: 'Sin agua potable permanente no se puede preparar comida. Revisa el tanque, su limpieza y la conexión al alcantarillado.' },
      { id: 'residuos', texto: 'Hay suficientes canecas con tapa para los residuos.', queHacer: 'Pon canecas con tapa en la cocina y en las zonas de servicio, y sácalas según tu programa de residuos.' },
    ],
  },
  {
    id: 'equipos',
    titulo: 'Equipos y utensilios',
    puntos: [
      { id: 'equipos', texto: 'Los equipos y utensilios alcanzan, están en buen estado y son lisos, sin grietas ni óxido.', queHacer: 'Cambia tablas rayadas, ollas despicadas y utensilios oxidados por otros de material sanitario.' },
    ],
  },
  {
    id: 'personal',
    titulo: 'Las personas que manipulan alimentos',
    puntos: [
      { id: 'manos', critico: true, texto: 'Todos se lavan las manos como dice el procedimiento, antes de empezar y cada vez que cambian de tarea.', queHacer: 'Pon el procedimiento de lavado de manos junto al lavamanos y revísalo con el equipo.' },
      { id: 'uniforme', texto: 'Usan uniforme completo de color claro.', queHacer: 'Entrega uniforme completo de color claro a cada persona y ten uno de cambio.' },
      { id: 'contaminacion', texto: 'No manejan dinero mientras preparan comida y usan bien guantes y tapabocas.', queHacer: 'Separa quién cobra de quién prepara, o pon un paso de lavado de manos después de recibir dinero.' },
      { id: 'limpieza', texto: 'Aplican la limpieza y desinfección del plan en áreas, superficies, herramientas y equipos.', queHacer: 'Repasa con el equipo qué se limpia en cada turno y con qué producto, como dice tu plan.' },
    ],
  },
  {
    id: 'materias',
    titulo: 'Materias primas',
    puntos: [
      { id: 'recepcion', texto: 'Reviso el estado de todo lo que llega antes de recibirlo.', queHacer: 'Revisa fecha de vencimiento, empaque y temperatura de cada pedido, y devuelve lo que no esté bien.' },
      { id: 'lavado', texto: 'Lavo los productos con agua potable antes de prepararlos.', queHacer: 'Define dónde y cómo se lavan frutas, verduras y demás productos antes de usarlos.' },
      { id: 'temperatura', critico: true, texto: 'Guardo cada producto a su temperatura: ambiente, nevera o congelador.', queHacer: 'Revisa que la nevera y el congelador enfríen bien y no los sobrecargues. Lo que necesita frío no puede quedar afuera.' },
      { id: 'rotacion', texto: 'Uso primero lo que llegó primero, para que nada se venza.', queHacer: 'Marca cada producto con la fecha en que llegó y pon lo más antiguo adelante.' },
    ],
  },
];

const PUNTOS = BLOQUES.flatMap((b) => b.puntos);
const OPCIONES: { id: Respuesta; texto: string }[] = [
  { id: 'cumple', texto: 'Cumplo' },
  { id: 'parcial', texto: 'A medias' },
  { id: 'no', texto: 'No cumplo' },
  { id: 'na', texto: 'No aplica' },
];
const VALOR: Record<Respuesta, number> = { cumple: 1, parcial: 0.5, no: 0, na: 0 };
const KEY = 'forja:demo-visita:v1';

type Nivel = { id: 'listo' | 'casi' | 'pendientes' | 'riesgo'; titulo: string; texto: string };
function nivelDe(porcentaje: number, criticoFalla: boolean, completo: boolean): Nivel {
  if (criticoFalla) return { id: 'riesgo', titulo: 'Riesgo alto', texto: 'Hay al menos un punto crítico sin cumplir. Arréglalo primero: es lo que más pesa en una visita.' };
  if (porcentaje === 100 && completo) return { id: 'listo', titulo: 'Listo para pedir la visita', texto: 'Cumples todo lo que respondiste. Mantén los registros al día.' };
  if (porcentaje >= 80) return { id: 'casi', titulo: 'Casi listo', texto: 'Te faltan pocos puntos. La Secretaría pide cumplir todo antes de pedir la visita.' };
  if (porcentaje >= 50) return { id: 'pendientes', titulo: 'Con pendientes', texto: 'Vas por buen camino, pero todavía hay varias cosas por resolver.' };
  return { id: 'riesgo', titulo: 'Riesgo alto', texto: 'Más de la mitad de los puntos están pendientes. Empieza por los críticos.' };
}

/** Fecha corta en español, armada a mano para que el servidor y el navegador escriban lo mismo. */
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const fechaLarga = (d: Date) => `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`;

function leerGuardado(raw: string | null): { respuestas: Record<string, Respuesta>; certificado: string } | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw) as { respuestas?: unknown; certificado?: unknown };
    const respuestas: Record<string, Respuesta> = {};
    if (d.respuestas && typeof d.respuestas === 'object') {
      for (const p of PUNTOS) {
        const v = (d.respuestas as Record<string, unknown>)[p.id];
        if (v === 'cumple' || v === 'parcial' || v === 'no' || v === 'na') respuestas[p.id] = v;
      }
    }
    const certificado = typeof d.certificado === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.certificado) ? d.certificado : '';
    return { respuestas, certificado };
  } catch {
    return null;
  }
}

export default function DemoVisitaSanitaria() {
  const uid = useId();
  const [respuestas, setRespuestas] = useState<Record<string, Respuesta>>({});
  const [certificado, setCertificado] = useState('');
  const [cargado, setCargado] = useState(false);
  const [hoy, setHoy] = useState<Date | null>(null);
  const [confirmar, setConfirmar] = useState(false);

  useEffect(() => {
    let guardado = null;
    try { guardado = leerGuardado(localStorage.getItem(KEY)); } catch { /* sin almacenamiento */ }
    if (guardado) {
      setRespuestas(guardado.respuestas);
      setCertificado(guardado.certificado);
    }
    setHoy(new Date());
    setCargado(true);
  }, []);

  useEffect(() => {
    if (!cargado) return;
    try { localStorage.setItem(KEY, JSON.stringify({ respuestas, certificado })); } catch { /* dura esta visita */ }
  }, [respuestas, certificado, cargado]);

  const r = useMemo(() => {
    const respondidos = PUNTOS.filter((p) => respuestas[p.id]);
    const aplican = respondidos.filter((p) => respuestas[p.id] !== 'na');
    const puntos = aplican.reduce((s, p) => s + VALOR[respuestas[p.id]], 0);
    const porcentaje = aplican.length ? Math.round((puntos / aplican.length) * 100) : 0;
    const criticoFalla = aplican.some((p) => p.critico && respuestas[p.id] !== 'cumple');
    const pendientes = aplican
      .filter((p) => respuestas[p.id] !== 'cumple')
      .sort((a, b) => Number(!!b.critico) - Number(!!a.critico) || VALOR[respuestas[a.id]] - VALOR[respuestas[b.id]]);
    return { respondidos: respondidos.length, aplican: aplican.length, porcentaje, criticoFalla, pendientes, completo: respondidos.length === PUNTOS.length };
  }, [respuestas]);

  const nivel = r.aplican ? nivelDe(r.porcentaje, r.criticoFalla, r.completo) : null;

  // Certificado médico: la Resolución 2674 de 2013 pide repetir el reconocimiento médico por lo menos una vez al año.
  const vence = certificado ? new Date(`${certificado}T12:00:00`) : null;
  if (vence) vence.setFullYear(vence.getFullYear() + 1);
  const dias = vence && hoy ? Math.ceil((vence.getTime() - hoy.getTime()) / 86_400_000) : null;

  const responder = (id: string, v: Respuesta) => setRespuestas((x) => ({ ...x, [id]: v }));
  const empezarDeNuevo = () => { setRespuestas({}); setCertificado(''); setConfirmar(false); };
  const ejemplo = () => {
    setConfirmar(false);
    const e: Record<string, Respuesta> = {};
    for (const p of PUNTOS) e[p.id] = 'cumple';
    Object.assign(e, { registros: 'no', capacitacion: 'parcial', paredes: 'parcial', certificado: 'parcial', rotacion: 'no' });
    setRespuestas(e);
  };

  const plan = [
    'Plan de trabajo antes de la visita sanitaria',
    '',
    nivel ? `Resultado: ${nivel.titulo} (${r.porcentaje}% de ${r.aplican} puntos)` : 'Resultado: sin respuestas todavía',
    '',
    ...(r.pendientes.length
      ? r.pendientes.map((p, i) => `${i + 1}. ${p.critico ? '[Crítico] ' : ''}${p.queHacer}`)
      : ['Sin pendientes en lo que respondí.']),
    ...(vence && dias !== null ? ['', `Certificado médico: vence el ${fechaLarga(vence)}${dias < 0 ? ' (ya venció)' : ''}`] : []),
    '',
    `(Autoevaluación de ejemplo hecha en la demo de ${BRAND.name}. No reemplaza la visita ni la lista oficial de la Secretaría de Salud.)`,
  ].join('\n');

  return (
    <>
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Apps y micro apps', href: '/apps' }, { label: 'Autoevaluación sanitaria de ejemplo' }]} />

      <section className="section page demo visita" aria-labelledby="visita-title">
        <div className="container">
          <p className="demo__aviso">
            <strong>Ejemplo ilustrativo. No es una herramienta oficial.</strong> No reemplaza la visita ni la lista de chequeo de la
            Secretaría Distrital de Salud, que son gratis. Si alguien te cobra por la visita, desconfía. Tus respuestas se guardan
            solo en este navegador.
          </p>

          <header className="demo__tienda">
            <h1 id="visita-title" className="page__title">¿Tu restaurante está listo para la visita sanitaria?</h1>
            <p className="demo__oficio">Responde {PUNTOS.length} puntos en cinco minutos y te queda un plan de trabajo en orden.</p>
            <p className="visita__fuente">
              Basado en lo que la Secretaría de Salud de Bogotá publica para restaurantes (Ley 9 de 1979 y Resolución 2674 de 2013).
              {' '}<a href="https://bogota.gov.co/mi-ciudad/salud/que-se-debe-tener-si-voy-tener-un-restaurante-en-bogota-este-2025" target="_blank" rel="noopener noreferrer">Ver la nota de la Alcaldía</a>
            </p>
          </header>

          <div className="demo__layout visita__layout">
            <div className="visita__preguntas">
              {BLOQUES.map((b) => (
                <section key={b.id} className="visita__bloque" aria-labelledby={`${uid}-${b.id}`}>
                  <h2 id={`${uid}-${b.id}`} className="demo__h2">{b.titulo}</h2>
                  <ol className="visita__lista">
                    {b.puntos.map((p) => (
                      <li key={p.id} className="visita__punto" data-punto={p.id}>
                        <fieldset>
                          <legend>
                            {p.critico && <span className="visita__critico">Crítico</span>}
                            {p.texto}
                          </legend>
                          <div className="respuestas">
                            {OPCIONES.map((o) => (
                              <label key={o.id} className={`respuesta respuesta--${o.id}`}>
                                <input type="radio" name={`${uid}-${p.id}`} checked={respuestas[p.id] === o.id} onChange={() => responder(p.id, o.id)} />
                                <span>{o.texto}</span>
                              </label>
                            ))}
                          </div>
                        </fieldset>
                      </li>
                    ))}
                  </ol>
                </section>
              ))}

              <section className="visita__bloque" aria-labelledby={`${uid}-fechas`}>
                <h2 id={`${uid}-fechas`} className="demo__h2">Fechas por vencer</h2>
                <div className="field pedido__campo">
                  <label htmlFor={`${uid}-cert`}>Fecha del último certificado médico <span>(el más antiguo del equipo)</span></label>
                  <input id={`${uid}-cert`} type="date" value={certificado} onChange={(e) => setCertificado(e.target.value)} aria-describedby={`${uid}-cert-nota`} />
                </div>
                <p id={`${uid}-cert-nota`} className="visita__vence" aria-live="polite">
                  {!vence && 'La Resolución 2674 de 2013 pide repetir el reconocimiento médico por lo menos una vez al año.'}
                  {vence && dias !== null && dias < 0 && <strong className="visita__vence--mal">Venció el {fechaLarga(vence)}. Renuévalo antes de la visita.</strong>}
                  {vence && dias !== null && dias >= 0 && dias <= 30 && <strong className="visita__vence--pronto">Vence el {fechaLarga(vence)}, en {dias} {dias === 1 ? 'día' : 'días'}.</strong>}
                  {vence && dias !== null && dias > 30 && `Vence el ${fechaLarga(vence)}. Te queda tiempo.`}
                </p>
              </section>
            </div>

            <div className="pedido visita__resultado" aria-labelledby={`${uid}-resultado`}>
              <h2 id={`${uid}-resultado`} className="demo__h2">Tu resultado</h2>
              <p className="visita__progreso">Respondiste {r.respondidos} de {PUNTOS.length} puntos.</p>
              <div
                className="visita__barra"
                role="progressbar"
                aria-label="Cumplimiento"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={r.porcentaje}
              >
                <span style={{ width: `${r.porcentaje}%` }} />
              </div>
              {nivel ? (
                <div className={`visita__nivel visita__nivel--${nivel.id}`} aria-live="polite">
                  <p className="visita__porcentaje">{r.porcentaje}%</p>
                  <p className="visita__nivel-titulo">{nivel.titulo}</p>
                  <p className="visita__nivel-texto">{nivel.texto}</p>
                  {!r.completo && <p className="visita__nivel-texto">Es un resultado parcial: faltan puntos por responder.</p>}
                </div>
              ) : (
                <p className="pedido__vacio">Responde los puntos para ver tu porcentaje y tu plan de trabajo.</p>
              )}

              {r.pendientes.length > 0 && (
                <>
                  <h3 className="visita__h3">Qué hacer primero</h3>
                  <ol className="visita__plan">
                    {r.pendientes.map((p) => (
                      <li key={p.id}>
                        {p.critico && <span className="visita__critico">Crítico</span>}
                        {p.queHacer}
                      </li>
                    ))}
                  </ol>
                </>
              )}

              <a
                className="btn btn--primary btn--block btn--lg visita__enviar"
                href={`https://wa.me/?text=${encodeURIComponent(plan)}`}
                target="_blank"
                rel="noopener noreferrer"
                data-no-lead=""
                onClick={() => track('demo_visita_plan', { porcentaje: r.porcentaje })}
              >
                <IconWhatsApp size={20} /> Enviar el plan por WhatsApp
              </a>
              <details className="pedido__vista">
                <summary>Ver el plan</summary>
                <pre>{plan}</pre>
              </details>
              <div className="visita__acciones">
                <button type="button" className="btn btn--secondary btn--sm" onClick={ejemplo}>Ver un ejemplo con respuestas</button>
                {confirmar ? (
                  <>
                    <button type="button" className="btn btn--secondary btn--sm" onClick={empezarDeNuevo}>Sí, borrar mis respuestas</button>
                    <button type="button" className="btn btn--quiet btn--sm" onClick={() => setConfirmar(false)}>No, dejarlas</button>
                  </>
                ) : (
                  <button type="button" className="btn btn--quiet btn--sm" onClick={() => setConfirmar(true)} disabled={r.respondidos === 0 && !certificado}>Empezar de nuevo</button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--alt" aria-labelledby="kit-visita-title">
        <div className="container demo__kit">
          <header className="section__head">
            <h2 id="kit-visita-title">¿Quieres esta autoevaluación para tus clientes o tu negocio?</h2>
            <p>
              Sirve para dueños de restaurantes y para asesores que preparan negocios para la visita. Se puede adaptar a panaderías,
              cafeterías, peluquerías y estéticas.
            </p>
          </header>
          <ul className="checks demo__incluye">
            <li><IconCheck size={16} /> Lista por tipo de negocio, con puntos críticos marcados</li>
            <li><IconCheck size={16} /> Porcentaje, nivel y plan de trabajo en orden</li>
            <li><IconCheck size={16} /> Avisos antes de que venzan certificados y registros</li>
            <li><IconCheck size={16} /> Historial de cada revisión para ver el avance</li>
          </ul>
          <a
            className="btn btn--primary btn--lg demo__cta"
            href={waLink(`Hola ${BRAND.name}, vi la autoevaluación para la visita sanitaria y quiero saber más`)}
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
