import { useEffect, useId, useRef, useState } from 'react';
import { BRAND, waLink } from '../config';
import { track } from '../analytics';
import { Breadcrumbs } from '../components/Layout';
import { IconCheck, IconWhatsApp } from '../components/Icons';
import { cop } from '../demo/dulceEsquina';

/*
 * Demo "¿Cuánto subir tus precios en 2027?" (D31 en docs/memoria/decisiones.md).
 * Para tiendas, panaderías y peluquerías: junta lo que sube en enero (nómina con el salario mínimo, arriendo con el
 * IPC, mercancía y servicios con la inflación) y dice cuánto subir los precios para seguir ganando lo mismo.
 * Cifras: mínimo 2026 $1.750.905 y auxilio $249.095 (Decreto 1470 de 2025); mínimo 2027 $1.927.746 y auxilio $294.254
 * (acuerdo del 15 dic 2026). El IPC de 2026 sale en enero de 2027, así que los porcentajes se pueden editar.
 * No es asesoría contable. Todo corre en el navegador y se guarda solo en localStorage.
 */

const MINIMO = { 2026: { salario: 1_750_905, auxilio: 249_095 }, 2027: { salario: 1_927_746, auxilio: 294_254 } } as const;
const KEY = 'forja:demo-precios-2027:v1';
const MAX_EMPLEADOS = 20;

type Aportes = 'paga' | 'exonerado';
type Datos = {
  ventas: string;
  mercancia: string;
  arriendo: string;
  servicios: string;
  otros: string;
  empleados: number;
  aportes: Aportes;
  inflacion: string; // porcentaje, con coma decimal
  ipc: string;
  precio: string;
};
const VACIO: Datos = { ventas: '', mercancia: '', arriendo: '', servicios: '', otros: '', empleados: 0, aportes: 'paga', inflacion: '6,6', ipc: '6,6', precio: '' };
const EJEMPLO: Datos = { ventas: '18.000.000', mercancia: '11.500.000', arriendo: '1.800.000', servicios: '650.000', otros: '400.000', empleados: 1, aportes: 'paga', inflacion: '6,6', ipc: '6,6', precio: '2.500' };

const monto = (t: string) => {
  const d = t.replace(/\D/g, '').slice(0, 12);
  return d ? Number(d) : 0;
};
const formatear = (t: string) => {
  const d = t.replace(/\D/g, '').slice(0, 12);
  return d ? cop(Number(d)).slice(1) : '';
};
// Porcentajes de 0 a 30 con hasta un decimal, escritos con coma o punto.
const limpiarPct = (t: string) => {
  const s = t.replace('.', ',').replace(/[^\d,]/g, '');
  const [ent = '', dec] = s.split(',');
  const e = ent.slice(0, 2);
  return dec === undefined ? e : `${e},${dec.slice(0, 1)}`;
};
const pctNum = (t: string) => {
  const n = Number(t.replace(',', '.'));
  return Number.isFinite(n) ? Math.min(Math.max(n, 0), 30) / 100 : 0;
};
const verPct = (n: number) => `${(n * 100).toLocaleString('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;

/** Costo mensual de un trabajador con salario mínimo para el empleador (prestaciones provisionadas). */
export function costoEmpleado(anio: 2026 | 2027, aportes: Aportes) {
  const { salario: s, auxilio: t } = MINIMO[anio];
  const base = s + t;
  const prestaciones = (base / 12) * 2 + 0.12 * (base / 12) + s / 24; // prima, cesantías, intereses y vacaciones
  const seguridad = 0.12 * s + 0.00522 * s + 0.04 * s; // pensión, ARL riesgo I y caja
  const parafiscales = aportes === 'paga' ? (0.085 + 0.02 + 0.03) * s : 0; // salud, SENA e ICBF
  return Math.round(base + prestaciones + seguridad + parafiscales);
}

const redondearPrecio = (p: number) => {
  const paso = p < 2_000 ? 50 : 100;
  return Math.ceil(p / paso) * paso;
};

function leerGuardado(raw: string | null): Datos | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw) as Record<string, unknown>;
    if (!d || typeof d !== 'object') return null;
    const txt = (v: unknown) => (typeof v === 'string' ? formatear(v) : '');
    const pct = (v: unknown, def: string) => (typeof v === 'string' && limpiarPct(v) !== '' ? limpiarPct(v) : def);
    const empleados = typeof d.empleados === 'number' && Number.isInteger(d.empleados) && d.empleados >= 0 && d.empleados <= MAX_EMPLEADOS ? d.empleados : 0;
    return {
      ventas: txt(d.ventas), mercancia: txt(d.mercancia), arriendo: txt(d.arriendo), servicios: txt(d.servicios), otros: txt(d.otros),
      empleados, aportes: d.aportes === 'exonerado' ? 'exonerado' : 'paga',
      inflacion: pct(d.inflacion, VACIO.inflacion), ipc: pct(d.ipc, VACIO.ipc), precio: txt(d.precio),
    };
  } catch {
    return null;
  }
}

type Linea = { id: string; nombre: string; antes: number; despues: number };

export default function DemoPrecios2027() {
  const uid = useId();
  const [d, setD] = useState<Datos>(VACIO);
  const [cargado, setCargado] = useState(false);
  const contado = useRef(false);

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

  const ventas = monto(d.ventas);
  const inflacion = pctNum(d.inflacion);
  const ipc = pctNum(d.ipc);
  const n = d.empleados;
  const lineas: Linea[] = [
    { id: 'mercancia', nombre: 'Mercancía e insumos', antes: monto(d.mercancia), despues: monto(d.mercancia) * (1 + inflacion) },
    { id: 'arriendo', nombre: 'Arriendo del local', antes: monto(d.arriendo), despues: monto(d.arriendo) * (1 + ipc) },
    { id: 'servicios', nombre: 'Servicios públicos', antes: monto(d.servicios), despues: monto(d.servicios) * (1 + inflacion) },
    { id: 'otros', nombre: 'Otros gastos', antes: monto(d.otros), despues: monto(d.otros) * (1 + inflacion) },
    { id: 'nomina', nombre: n === 1 ? '1 empleado con mínimo' : `${n} empleados con mínimo`, antes: n * costoEmpleado(2026, d.aportes), despues: n * costoEmpleado(2027, d.aportes) },
  ].map((l) => ({ ...l, despues: Math.round(l.despues) }));
  const costos = lineas.reduce((a, l) => a + l.antes, 0);
  const costos27 = lineas.reduce((a, l) => a + l.despues, 0);
  const ganancia = ventas - costos;
  const listo = ventas > 0 && costos > 0;
  const pierde = listo && ganancia <= 0;
  // Misma ganancia en pesos (lo mínimo) y mismo margen en porcentaje, vendiendo las mismas cantidades.
  const subirPesos = listo ? (pierde ? costos27 / ventas - 1 : (costos27 + ganancia) / ventas - 1) : 0;
  const margen = listo && !pierde ? ganancia / ventas : 0;
  const subirMargen = listo && !pierde ? costos27 / (1 - margen) / ventas - 1 : 0;
  const precio = monto(d.precio);

  // La analítica solo cuenta que alguien vio un resultado, nunca los montos.
  useEffect(() => {
    if (listo && !contado.current) {
      contado.current = true;
      track('demo_precios_resultado', {});
    }
  }, [listo]);

  const campo = (k: 'ventas' | 'mercancia' | 'arriendo' | 'servicios' | 'otros' | 'precio', label: string, ayuda: string) => (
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

  const campoPct = (k: 'inflacion' | 'ipc', label: string, ayuda: string) => (
    <div className="field">
      <label htmlFor={`${uid}-${k}`}>{label}</label>
      <div className="precios__pct">
        <input
          id={`${uid}-${k}`} inputMode="decimal" autoComplete="off" value={d[k]} aria-describedby={`${uid}-${k}-ayuda`}
          onChange={(e) => cambiar(k, limpiarPct(e.target.value))}
        />
        <span aria-hidden="true">%</span>
      </div>
      <p id={`${uid}-${k}-ayuda`} className="empleo__cuenta">{ayuda}</p>
    </div>
  );

  return (
    <>
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Apps y micro apps', href: '/apps' }, { label: 'Precios 2027 de ejemplo' }]} />

      <section className="section page demo factura precios" aria-labelledby="precios-title">
        <div className="container">
          <p className="demo__aviso">
            <strong>Ejemplo ilustrativo. No es asesoría contable.</strong> Usa el salario mínimo de 2027 acordado el 15 de diciembre
            de 2026. El IPC de 2026 sale en enero, así que puedes cambiar los porcentajes. Lo que escribes se guarda solo en este navegador.
          </p>

          <header className="demo__tienda">
            <h1 id="precios-title" className="page__title">¿Cuánto subir tus precios en 2027?</h1>
            <p className="demo__oficio">
              En enero suben juntos el mínimo, el arriendo y la mercancía. Escribe lo que vendes y gastas en un mes normal y mira
              cuánto subir tus precios para seguir ganando lo mismo. El mínimo pasa a <strong>{cop(MINIMO[2027].salario)}</strong>.
            </p>
          </header>

          <div className="demo__layout factura__layout">
            <form className="empleo__form" onSubmit={(e) => e.preventDefault()} noValidate>
              <fieldset className="empleo__grupo">
                <legend className="demo__h2">Un mes normal de 2026</legend>
                <div className="empleo__campos">
                  {campo('ventas', 'Ventas del mes', 'Todo lo que vendes en un mes, en efectivo y digital.')}
                  {campo('mercancia', 'Mercancía e insumos', 'Lo que pagas a proveedores en el mes.')}
                  {campo('arriendo', 'Arriendo del local', 'Si el local es tuyo, déjalo vacío.')}
                  {campo('servicios', 'Servicios públicos', 'Luz, agua, gas, internet y teléfono.')}
                  {campo('otros', 'Otros gastos', 'Bolsas, transporte, aseo, contador.')}
                </div>
              </fieldset>

              <fieldset className="empleo__grupo">
                <legend className="demo__h2">Tus empleados</legend>
                <div className="field">
                  <label htmlFor={`${uid}-empleados`}>Empleados con salario mínimo</label>
                  <select id={`${uid}-empleados`} value={d.empleados} onChange={(e) => cambiar('empleados', Number(e.target.value))}>
                    {Array.from({ length: MAX_EMPLEADOS + 1 }, (_, i) => <option key={i} value={i}>{i === 0 ? 'Ninguno' : i}</option>)}
                  </select>
                </div>
                <fieldset className="factura__pregunta">
                  <legend>¿Pagas salud, SENA e ICBF por ellos?</legend>
                  <div className="respuestas factura__opciones">
                    {([['paga', 'Sí, los pago'], ['exonerado', 'No, estoy exonerado']] as const).map(([v, t]) => (
                      <label key={v} className="respuesta">
                        <input type="radio" name={`${uid}-aportes`} checked={d.aportes === v} onChange={() => cambiar('aportes', v)} />
                        <span>{t}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <p className="empleo__cuenta">
                  Cada uno te cuesta unos {cop(costoEmpleado(2027, d.aportes))} al mes en 2027, con prestaciones; en 2026, {cop(costoEmpleado(2026, d.aportes))}.
                </p>
              </fieldset>

              <fieldset className="empleo__grupo">
                <legend className="demo__h2">Cuánto suben</legend>
                <div className="empleo__campos">
                  {campoPct('inflacion', 'Inflación esperada', 'Para mercancía, servicios y otros gastos. Iba en 6,62% en noviembre de 2026.')}
                  {campoPct('ipc', 'Aumento del arriendo', 'No puede pasar el IPC de 2026, que el DANE publica en enero.')}
                </div>
              </fieldset>
            </form>

            <div className="pedido factura__resultado precios__resultado">
              <h2 className="demo__h2">Tu resultado</h2>
              {!listo && <p className="pedido__vacio">Escribe tus ventas y al menos un gasto para ver cuánto subir.</p>}

              {listo && (
                <div className={`visita__nivel factura__estado ${pierde ? 'factura__estado--pasado' : 'factura__estado--cerca'}`} aria-live="polite">
                  <p className="visita__nivel-titulo">
                    {pierde ? 'Hoy tus gastos ya pasan tus ventas' : `Sube tus precios un ${verPct(subirPesos)}`}
                  </p>
                  <p className="visita__nivel-texto">
                    {pierde
                      ? `Solo para no perder en 2027 tendrías que subir un ${verPct(subirPesos)}. Revisa tus gastos antes de subir precios.`
                      : `Así sigues ganando ${cop(ganancia)} al mes, vendiendo lo mismo que hoy.`}
                  </p>
                </div>
              )}

              {listo && (
                <>
                  <p className="precios__resumen">
                    Tus gastos pasan de <strong>{cop(costos)}</strong> a <strong>{cop(costos27)}</strong> al mes
                    ({verPct(costos27 / costos - 1)} más).
                  </p>
                  <ul className="factura__medidas precios__lineas">
                    {lineas.filter((l) => l.antes > 0).map((l) => (
                      <li key={l.id} className="factura__medida" data-linea={l.id}>
                        <p className="factura__medida-nombre"><span>{l.nombre}</span> <strong>+{cop(l.despues - l.antes)}</strong></p>
                        <p className="empleo__cuenta">{cop(l.antes)} a {cop(l.despues)} al mes.</p>
                      </li>
                    ))}
                  </ul>
                  {!pierde && (
                    <p className="factura__nota">
                      Para mantener tu margen de {verPct(margen)} sobre las ventas, tendrías que subir un {verPct(subirMargen)}.
                    </p>
                  )}

                  <h3 className="visita__h3">Calcula un precio</h3>
                  {campo('precio', 'Precio actual de un producto', 'El nuevo precio se redondea hacia arriba a $50 o $100.')}
                  {precio > 0 && (
                    <p className="precios__nuevo" data-nuevo-precio="">
                      Pasa de {cop(precio)} a <strong>{cop(redondearPrecio(precio * (1 + subirPesos)))}</strong>.
                    </p>
                  )}
                  <p className="factura__nota">
                    Si vendes menos al subir, la ganancia baja. Sube primero lo que más se vende y menos se compara, y deja quietos los
                    precios que el cliente conoce de memoria.
                  </p>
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

      <section className="section section--alt" aria-labelledby="kit-precios-title">
        <div className="container demo__kit">
          <header className="section__head">
            <h2 id="kit-precios-title">¿Quieres esta cuenta con los números reales de tu negocio?</h2>
            <p>Una versión real toma tus ventas y gastos de las cuentas del día y te avisa cuando un costo sube.</p>
          </header>
          <ul className="checks demo__incluye">
            <li><IconCheck size={16} /> Salario mínimo, arriendo e inflación al día</li>
            <li><IconCheck size={16} /> Nueva lista de precios lista para imprimir</li>
            <li><IconCheck size={16} /> Conectada con las cuentas del día</li>
            <li><IconCheck size={16} /> Aviso cuando el margen baja</li>
          </ul>
          <a
            className="btn btn--primary btn--lg demo__cta"
            href={waLink(`Hola ${BRAND.name}, vi la calculadora de precios 2027 y quiero saber más`)}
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
