import { useEffect, useId, useState } from 'react';
import { BRAND, waLink } from '../config';
import { track } from '../analytics';
import { Breadcrumbs } from '../components/Layout';
import { IconCheck, IconWhatsApp } from '../components/Icons';
import { cop } from '../demo/dulceEsquina';

/*
 * Demo de aviso de facturación electrónica (D30 en docs/memoria/decisiones.md).
 * Para personas naturales con negocio pequeño que hoy son "no responsables de IVA": muestra qué tan cerca están de los
 * topes del parágrafo 3 del artículo 437 del Estatuto Tributario, que al pasarlos las vuelven responsables de IVA y
 * obligadas a facturar electrónicamente. NO es asesoría tributaria. Valores: UVT 2025 = $49.799 y UVT 2026 = $52.374
 * (DIAN). La UVT 2027 propuesta ($55.673) no se usa porque era un proyecto de resolución al 16 dic 2026.
 * Todo corre en el navegador y se guarda solo en localStorage.
 */

const UVT_2025 = 49_799;
const UVT_2026 = 52_374;
const TOPE_2025 = 3_500 * UVT_2025; // $174.296.500
const TOPE_2026 = 3_500 * UVT_2026; // $183.309.000
const CERCA = 0.8;
const KEY = 'forja:demo-facturacion:v1';
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

type SiNo = 'si' | 'no' | '';
type Datos = {
  ingresos2025: string;
  ventas2026: string;
  mes: number; // meses de 2026 que cubren las ventas, 1 a 12
  contrato: string;
  consignaciones: string;
  establecimientos: '1' | 'varios' | '';
  franquicia: SiNo;
  aduanero: SiNo;
  simple: SiNo;
};
const VACIO: Datos = { ingresos2025: '', ventas2026: '', mes: 11, contrato: '', consignaciones: '', establecimientos: '', franquicia: '', aduanero: '', simple: '' };
const EJEMPLO: Datos = { ingresos2025: '128.000.000', ventas2026: '152.000.000', mes: 9, contrato: '6.500.000', consignaciones: '141.000.000', establecimientos: '1', franquicia: 'no', aduanero: 'no', simple: 'no' };

const monto = (t: string) => {
  const d = t.replace(/\D/g, '').slice(0, 12);
  return d ? Number(d) : 0;
};
const formatear = (t: string) => {
  const d = t.replace(/\D/g, '').slice(0, 12);
  return d ? cop(Number(d)).slice(1) : '';
};
const pct = (n: number, tope: number) => Math.round((n / tope) * 100);

function leerGuardado(raw: string | null): Datos | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw) as Record<string, unknown>;
    if (!d || typeof d !== 'object') return null;
    const txt = (v: unknown) => (typeof v === 'string' ? formatear(v) : '');
    const sino = (v: unknown): SiNo => (v === 'si' || v === 'no' ? v : '');
    const mes = typeof d.mes === 'number' && Number.isInteger(d.mes) && d.mes >= 1 && d.mes <= 12 ? d.mes : VACIO.mes;
    return {
      ingresos2025: txt(d.ingresos2025), ventas2026: txt(d.ventas2026), mes, contrato: txt(d.contrato), consignaciones: txt(d.consignaciones),
      establecimientos: d.establecimientos === '1' || d.establecimientos === 'varios' ? d.establecimientos : '',
      franquicia: sino(d.franquicia), aduanero: sino(d.aduanero), simple: sino(d.simple),
    };
  } catch {
    return null;
  }
}

type Medida = { id: string; nombre: string; valor: number; tope: number; nota: string };

export default function DemoAvisoFacturacion() {
  const uid = useId();
  const [d, setD] = useState<Datos>(VACIO);
  const [cargado, setCargado] = useState(false);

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

  const ventas = monto(d.ventas2026);
  const proyeccion = d.mes > 0 ? Math.round((ventas / d.mes) * 12) : 0;
  const medidas: Medida[] = [
    { id: 'ingresos2025', nombre: 'Ingresos de 2025', valor: monto(d.ingresos2025), tope: TOPE_2025, nota: 'por ventas o servicios que pagan IVA' },
    { id: 'ventas2026', nombre: 'Ventas de 2026 hasta ahora', valor: ventas, tope: TOPE_2026, nota: 'por ventas o servicios que pagan IVA' },
    { id: 'contrato', nombre: 'Contrato más grande de 2026', valor: monto(d.contrato), tope: TOPE_2026, nota: 'cuenta cada contrato por separado' },
    { id: 'consignaciones', nombre: 'Consignaciones e inversiones de 2026', valor: monto(d.consignaciones), tope: TOPE_2026, nota: 'lo que te entró al banco por el negocio' },
  ];
  const pasados = medidas.filter((m) => m.valor >= m.tope);
  const condiciones = [
    d.establecimientos === 'varios' && 'Tienes más de un local, oficina o establecimiento.',
    d.franquicia === 'si' && 'Tienes una franquicia, concesión o regalía.',
    d.aduanero === 'si' && 'Eres usuario aduanero.',
  ].filter(Boolean) as string[];
  const respondio = medidas.some((m) => m.valor > 0) || condiciones.length > 0 || d.establecimientos !== '';
  const mayor = medidas.reduce((a, m) => Math.max(a, m.valor / m.tope), 0);
  const proyectaPasar = ventas > 0 && proyeccion >= TOPE_2026;

  type Estado = { id: 'pasado' | 'cerca' | 'bien'; titulo: string; texto: string };
  const estado: Estado | null = !respondio
    ? null
    : pasados.length || condiciones.length
      ? { id: 'pasado', titulo: 'Ya te toca facturar electrónicamente', texto: 'Con lo que escribiste, dejas de ser no responsable de IVA. Eso te obliga a cobrar IVA y a facturar electrónicamente.' }
      : mayor >= CERCA || proyectaPasar
        ? { id: 'cerca', titulo: 'Estás cerca del tope', texto: 'Todavía no lo pasas, pero vas rápido. Prepárate antes de que llegue.' }
        : { id: 'bien', titulo: 'Por ahora sigues como no responsable de IVA', texto: 'Con lo que escribiste no pasas ningún tope. Revisa cada mes.' };

  // La analítica solo recibe el estado cuando cambia, nunca los montos.
  const estadoId = estado?.id;
  useEffect(() => {
    if (estadoId) track('demo_facturacion_resultado', { estado: estadoId });
  }, [estadoId]);

  const montoCampo = (k: 'ingresos2025' | 'ventas2026' | 'contrato' | 'consignaciones', label: string, ayuda: string) => (
    <div className="field">
      <label htmlFor={`${uid}-${k}`}>{label}</label>
      <div className="factura__monto">
        <span aria-hidden="true">$</span>
        <input
          id={`${uid}-${k}`} inputMode="numeric" autoComplete="off" value={d[k]} aria-describedby={`${uid}-${k}-ayuda`}
          onChange={(e) => cambiar(k, formatear(e.target.value))}
        />
      </div>
      <p id={`${uid}-${k}-ayuda`} className="empleo__cuenta">{ayuda}</p>
    </div>
  );

  const radio = (k: 'establecimientos' | 'franquicia' | 'aduanero' | 'simple', legend: string, opciones: [string, string][]) => (
    <fieldset className="factura__pregunta">
      <legend>{legend}</legend>
      <div className="respuestas factura__opciones">
        {opciones.map(([v, t]) => (
          <label key={v} className="respuesta">
            <input type="radio" name={`${uid}-${k}`} checked={d[k] === v} onChange={() => cambiar(k, v as never)} />
            <span>{t}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );

  return (
    <>
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Apps y micro apps', href: '/apps' }, { label: 'Aviso de facturación de ejemplo' }]} />

      <section className="section page demo factura" aria-labelledby="factura-title">
        <div className="container">
          <p className="demo__aviso">
            <strong>Ejemplo ilustrativo. No es asesoría tributaria</strong> ni una herramienta de la DIAN. Usa los topes de 2026 para
            personas naturales; confirma tu caso con un contador. Lo que escribes se guarda solo en este navegador.
          </p>

          <header className="demo__tienda">
            <h1 id="factura-title" className="page__title">¿Ya te toca facturar electrónicamente?</h1>
            <p className="demo__oficio">
              Si tienes un negocio pequeño y hoy no cobras IVA, mira qué tan cerca estás de los topes. El de 2026 es de 3.500 UVT:
              {' '}<strong>{cop(TOPE_2026)}</strong>.
            </p>
          </header>

          <div className="demo__layout factura__layout">
            <form className="empleo__form" onSubmit={(e) => e.preventDefault()} noValidate>
              <fieldset className="empleo__grupo">
                <legend className="demo__h2">Tus montos</legend>
                <div className="empleo__campos">
                  {montoCampo('ingresos2025', 'Ingresos de 2025', `Tope: ${cop(TOPE_2025)} (3.500 UVT de 2025).`)}
                  {montoCampo('ventas2026', 'Ventas de 2026 hasta ahora', 'Ventas o servicios que pagan IVA, aunque hoy no lo cobres.')}
                  <div className="field">
                    <label htmlFor={`${uid}-mes`}>Esas ventas van hasta</label>
                    <select id={`${uid}-mes`} value={d.mes} onChange={(e) => cambiar('mes', Number(e.target.value))}>
                      {MESES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
                    </select>
                  </div>
                  {montoCampo('contrato', 'Contrato más grande de 2026', 'Si no firmaste contratos, déjalo vacío.')}
                  {montoCampo('consignaciones', 'Consignaciones e inversiones de 2026', 'Lo que entró a tus cuentas por el negocio.')}
                </div>
              </fieldset>

              <fieldset className="empleo__grupo">
                <legend className="demo__h2">Tu negocio</legend>
                {radio('establecimientos', '¿Cuántos locales, oficinas o establecimientos tienes?', [['1', 'Uno o ninguno'], ['varios', 'Más de uno']])}
                {radio('franquicia', '¿Tienes una franquicia, concesión o regalía?', [['no', 'No'], ['si', 'Sí']])}
                {radio('aduanero', '¿Eres usuario aduanero?', [['no', 'No'], ['si', 'Sí']])}
                {radio('simple', '¿Estás en el Régimen Simple de Tributación?', [['no', 'No'], ['si', 'Sí']])}
              </fieldset>
            </form>

            <div className="pedido factura__resultado">
              <h2 className="demo__h2">Tu resultado</h2>
              {!estado && <p className="pedido__vacio">Escribe tus montos para ver qué tan cerca estás.</p>}
              {estado && (
                <div className={`visita__nivel factura__estado factura__estado--${estado.id}`} aria-live="polite">
                  <p className="visita__nivel-titulo">{estado.titulo}</p>
                  <p className="visita__nivel-texto">{estado.texto}</p>
                </div>
              )}

              <ul className="factura__medidas">
                {medidas.map((m) => {
                  const p = pct(m.valor, m.tope);
                  return (
                    <li key={m.id} className={m.valor >= m.tope ? 'factura__medida factura__medida--pasa' : p >= CERCA * 100 ? 'factura__medida factura__medida--cerca' : 'factura__medida'} data-medida={m.id}>
                      <p className="factura__medida-nombre"><span>{m.nombre}</span> <strong>{p}%</strong></p>
                      <div className="visita__barra" role="progressbar" aria-label={`${m.nombre}: porcentaje del tope`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(p, 100)}>
                        <span style={{ width: `${Math.min(p, 100)}%` }} />
                      </div>
                      <p className="empleo__cuenta">{cop(m.valor)} de {cop(m.tope)}, {m.nota}.</p>
                    </li>
                  );
                })}
              </ul>

              {ventas > 0 && (
                <p className="factura__proyeccion">
                  Al ritmo de enero a {MESES[d.mes - 1]}, cerrarías 2026 con unos <strong>{cop(proyeccion)}</strong>
                  {proyectaPasar ? ', por encima del tope.' : ', por debajo del tope.'}
                </p>
              )}

              {condiciones.length > 0 && (
                <ul className="visita__plan factura__condiciones">
                  {condiciones.map((c) => <li key={c}>{c}</li>)}
                </ul>
              )}

              {d.simple === 'si' && (
                <p className="factura__nota">
                  En el Régimen Simple ya debes facturar electrónicamente, pases o no el tope. Si solo tienes una tienda pequeña,
                  minimercado o peluquería, no cobras IVA.
                </p>
              )}

              {estado && estado.id !== 'bien' && (
                <>
                  <h3 className="visita__h3">Qué hacer</h3>
                  <ol className="visita__plan">
                    <li>Habla con un contador para confirmar tu caso antes de cambiar algo.</li>
                    <li>Actualiza tu RUT con la responsabilidad de IVA cuando corresponda.</li>
                    <li>Habilítate como facturador electrónico. La DIAN tiene un servicio gratuito de facturación.</li>
                  </ol>
                </>
              )}

              <div className="visita__acciones">
                <button type="button" className="btn btn--secondary btn--sm" onClick={() => setD(EJEMPLO)}>Ver un ejemplo</button>
                <button type="button" className="btn btn--quiet btn--sm" onClick={() => setD(VACIO)} disabled={JSON.stringify(d) === JSON.stringify(VACIO)}>Borrar todo</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--alt" aria-labelledby="kit-factura-title">
        <div className="container demo__kit">
          <header className="section__head">
            <h2 id="kit-factura-title">¿Quieres este aviso para tu negocio o para los clientes de tu oficina contable?</h2>
            <p>Una versión real puede tomar las ventas de las cuentas del día y avisar sola cuando te acercas al tope.</p>
          </header>
          <ul className="checks demo__incluye">
            <li><IconCheck size={16} /> Topes al día con la UVT de cada año</li>
            <li><IconCheck size={16} /> Aviso al 80% y proyección del cierre del año</li>
            <li><IconCheck size={16} /> Lista de pasos para cuando te toque facturar</li>
            <li><IconCheck size={16} /> Panel para contadores con varios clientes</li>
          </ul>
          <a
            className="btn btn--primary btn--lg demo__cta"
            href={waLink(`Hola ${BRAND.name}, vi el aviso de facturación electrónica y quiero saber más`)}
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
