import { useEffect, useId, useMemo, useState, type FormEvent } from 'react';
import { BRAND, waLink } from '../config';
import { track } from '../analytics';
import { Breadcrumbs } from '../components/Layout';
import { IconCheck, IconWhatsApp } from '../components/Icons';
import { PRODUCTOS, TIENDA, cop } from '../demo/dulceEsquina';

/*
 * Demo de "cuentas del día" (D27 en docs/memoria/decisiones.md): la micro app que acompaña al kit para vender por WhatsApp.
 * El negocio es de EJEMPLO. Todo corre en el navegador: los movimientos se guardan solo en localStorage de este
 * navegador, no hay servidor ni base de datos. El resumen y los cobros salen como texto en un enlace de WhatsApp que
 * abre el chat sin destinatario (wa.me/?text=): la persona elige a quién mandarlo.
 */

type Tipo = 'venta' | 'gasto' | 'abono';
type MedioVenta = 'Efectivo' | 'Nequi' | 'Bre-B' | 'Fiado';
type MedioPago = 'Efectivo' | 'Transferencia';
type Movimiento = {
  id: string;
  tipo: Tipo;
  monto: number;
  concepto: string;
  medio: MedioVenta | MedioPago;
  cliente: string;
  hora: string;
};

const MEDIOS_VENTA: MedioVenta[] = ['Efectivo', 'Nequi', 'Bre-B', 'Fiado'];
const MEDIOS_PAGO: MedioPago[] = ['Efectivo', 'Transferencia'];
const CATEGORIAS_GASTO = ['Insumos', 'Arriendo y servicios', 'Domicilios', 'Empaques', 'Otro'] as const;

const KEY = 'forja:demo-cuentas:v1';
const MAX_MONTO = 99_999_999;
const MAX_MOVIMIENTOS = 300;
const MAX_TEXTO = 80;
const MAX_CLIENTE = 40;

/** Convierte lo que escribe la persona ("12.000", "$12000", "12 000") en pesos. 0 si no hay un número válido. */
function leerMonto(texto: string) {
  const digitos = texto.replace(/\D/g, '').slice(0, 9);
  const n = Number(digitos);
  return Number.isFinite(n) && n > 0 && n <= MAX_MONTO ? n : 0;
}

/** Hora corta como se escribe en Colombia: "3:05 p. m.". */
function horaActual(d = new Date()) {
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${h % 12 || 12}:${m} ${h < 12 ? 'a. m.' : 'p. m.'}`;
}

const clave = (cliente: string) => cliente.trim().toLocaleLowerCase('es-CO');

/** Revisa lo que viene de localStorage: cualquier dato raro se descarta en vez de romper la página. */
function leerGuardado(raw: string | null): { movimientos: Movimiento[]; base: string; contado: string } | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw) as { movimientos?: unknown; base?: unknown; contado?: unknown };
    if (!Array.isArray(d.movimientos)) return null;
    const movimientos = d.movimientos
      .filter((m): m is Movimiento => {
        if (!m || typeof m !== 'object') return false;
        const x = m as Record<string, unknown>;
        const medios: string[] = x.tipo === 'venta' ? MEDIOS_VENTA : MEDIOS_PAGO;
        return (
          (x.tipo === 'venta' || x.tipo === 'gasto' || x.tipo === 'abono') &&
          typeof x.id === 'string' && x.id.length <= 40 &&
          typeof x.monto === 'number' && Number.isInteger(x.monto) && x.monto > 0 && x.monto <= MAX_MONTO &&
          typeof x.concepto === 'string' && x.concepto.length <= MAX_TEXTO &&
          typeof x.cliente === 'string' && x.cliente.length <= MAX_CLIENTE &&
          typeof x.hora === 'string' && x.hora.length <= 12 &&
          typeof x.medio === 'string' && medios.includes(x.medio)
        );
      })
      .slice(0, MAX_MOVIMIENTOS);
    const texto = (v: unknown) => (typeof v === 'string' ? v.slice(0, 12) : '');
    return { movimientos, base: texto(d.base), contado: texto(d.contado) };
  } catch {
    return null;
  }
}

/** Un día cualquiera de Dulce Esquina, para ver la app con datos sin tener que escribirlos. */
function diaDeEjemplo(): Movimiento[] {
  const m = (id: string, tipo: Tipo, monto: number, concepto: string, medio: Movimiento['medio'], hora: string, cliente = ''): Movimiento =>
    ({ id, tipo, monto, concepto, medio, hora, cliente });
  return [
    m('e8', 'venta', 12000, 'Galletas de avena', 'Efectivo', '5:30 p. m.'),
    m('e7', 'venta', 17000, '2 postres de natas', 'Fiado', '3:10 p. m.', 'Andrés'),
    m('e6', 'gasto', 6000, 'Domicilios: entrega en Teusaquillo', 'Efectivo', '2:20 p. m.'),
    m('e5', 'venta', 28000, 'Café de origen', 'Nequi', '1:45 p. m.'),
    m('e4', 'venta', 11000, 'Cheesecake de maracuyá', 'Fiado', '12:30 p. m.', 'Doña Marta'),
    m('e3', 'venta', 68000, 'Torta de chocolate entera', 'Bre-B', '11:02 a. m.'),
    m('e2', 'venta', 13000, '2 brownies', 'Efectivo', '10:15 a. m.'),
    m('e1', 'gasto', 46000, 'Insumos: harina, huevos y mantequilla', 'Efectivo', '8:40 a. m.'),
  ];
}

const enlaceChat = (texto: string) => `https://wa.me/?text=${encodeURIComponent(texto)}`;

export default function DemoCuentas() {
  const uid = useId();
  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [base, setBase] = useState('');
  const [contado, setContado] = useState('');
  const [cargado, setCargado] = useState(false);
  const [confirmarBorrado, setConfirmarBorrado] = useState(false);
  const [aviso, setAviso] = useState('');

  // Formulario
  const [tipo, setTipo] = useState<'venta' | 'gasto'>('venta');
  const [montoTexto, setMontoTexto] = useState('');
  const [concepto, setConcepto] = useState('');
  const [medioVenta, setMedioVenta] = useState<MedioVenta>('Efectivo');
  const [cliente, setCliente] = useState('');
  const [categoria, setCategoria] = useState<(typeof CATEGORIAS_GASTO)[number]>('Insumos');
  const [medioGasto, setMedioGasto] = useState<MedioPago>('Efectivo');
  const [intento, setIntento] = useState(false);

  // Lo guardado se lee después de montar, para que el HTML prerenderizado y el del navegador coincidan.
  useEffect(() => {
    let guardado = null;
    try { guardado = leerGuardado(localStorage.getItem(KEY)); } catch { /* sin almacenamiento */ }
    if (guardado) {
      setMovimientos(guardado.movimientos);
      setBase(guardado.base);
      setContado(guardado.contado);
    }
    setCargado(true);
  }, []);

  useEffect(() => {
    if (!cargado) return;
    try { localStorage.setItem(KEY, JSON.stringify({ movimientos, base, contado })); } catch { /* sin almacenamiento: dura esta visita */ }
  }, [movimientos, base, contado, cargado]);

  const c = useMemo(() => {
    const suma = (f: (m: Movimiento) => boolean) => movimientos.filter(f).reduce((s, m) => s + m.monto, 0);
    const ventas = suma((m) => m.tipo === 'venta');
    const porMedio = MEDIOS_VENTA.map((medio) => ({ medio, total: suma((m) => m.tipo === 'venta' && m.medio === medio) }));
    const gastos = suma((m) => m.tipo === 'gasto');

    const deudas = new Map<string, { nombre: string; total: number }>();
    for (const m of [...movimientos].reverse()) {
      if (!(m.tipo === 'abono' || (m.tipo === 'venta' && m.medio === 'Fiado'))) continue;
      const k = clave(m.cliente);
      const d = deudas.get(k) ?? { nombre: m.cliente.trim(), total: 0 };
      d.total += m.tipo === 'abono' ? -m.monto : m.monto;
      deudas.set(k, d);
    }
    const fiados = [...deudas.values()].filter((d) => d.total > 0).sort((a, b) => b.total - a.total);
    const fiado = fiados.reduce((s, d) => s + d.total, 0);

    const efectivoEntra = suma((m) => (m.tipo === 'venta' || m.tipo === 'abono') && m.medio === 'Efectivo');
    const efectivoSale = suma((m) => m.tipo === 'gasto' && m.medio === 'Efectivo');
    const esperado = leerMonto(base) + efectivoEntra - efectivoSale;
    const transferencias = suma((m) => (m.tipo === 'venta' && (m.medio === 'Nequi' || m.medio === 'Bre-B')) || (m.tipo === 'abono' && m.medio === 'Transferencia'));
    return { ventas, porMedio, gastos, queda: ventas - gastos, fiados, fiado, esperado, transferencias };
  }, [movimientos, base]);

  const contadoNum = contado.trim() === '' ? null : Number(contado.replace(/\D/g, '').slice(0, 9));
  const diferencia = contadoNum === null ? null : contadoNum - c.esperado;

  const monto = leerMonto(montoTexto);
  const faltaMonto = monto === 0;
  const faltaCliente = tipo === 'venta' && medioVenta === 'Fiado' && cliente.trim() === '';
  const errorMonto = intento && faltaMonto;
  const errorCliente = intento && faltaCliente;

  const anotar = (e: FormEvent) => {
    e.preventDefault();
    if (faltaMonto || faltaCliente) { setIntento(true); return; }
    if (movimientos.length >= MAX_MOVIMIENTOS) { setAviso(`Esta demo guarda hasta ${MAX_MOVIMIENTOS} movimientos.`); return; }
    const nuevo: Movimiento = {
      id: `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      tipo,
      monto,
      concepto: (tipo === 'gasto' ? `${categoria}${concepto.trim() ? `: ${concepto.trim()}` : ''}` : concepto.trim() || 'Venta').slice(0, MAX_TEXTO),
      medio: tipo === 'venta' ? medioVenta : medioGasto,
      cliente: tipo === 'venta' && medioVenta === 'Fiado' ? cliente.trim().slice(0, MAX_CLIENTE) : '',
      hora: horaActual(),
    };
    setMovimientos((ms) => [nuevo, ...ms]);
    setAviso(`${tipo === 'venta' ? 'Venta' : 'Gasto'} de ${cop(monto)} anotado.`);
    setMontoTexto('');
    setConcepto('');
    setCliente('');
    setIntento(false);
    track('demo_cuentas_anotar', { tipo, medio: nuevo.medio });
  };

  const ventaRapida = (nombre: string, precio: number) => {
    setTipo('venta');
    setConcepto(nombre);
    setMontoTexto(cop(precio).slice(1));
  };

  const registrarPago = (nombre: string, total: number, medio: MedioPago) => {
    const abono: Movimiento = {
      id: `a${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      tipo: 'abono', monto: total, concepto: 'Pago de fiado', medio, cliente: nombre, hora: horaActual(),
    };
    setMovimientos((ms) => [abono, ...ms]);
    setAviso(`${nombre} quedó al día: ${cop(total)} en ${medio.toLowerCase()}.`);
  };

  const borrar = (m: Movimiento) => {
    setMovimientos((ms) => ms.filter((x) => x.id !== m.id));
    setAviso(`Se borró ${m.tipo === 'gasto' ? 'el gasto' : m.tipo === 'abono' ? 'el pago' : 'la venta'} de ${cop(m.monto)}.`);
  };

  const cargarEjemplo = () => {
    setMovimientos(diaDeEjemplo());
    setBase('50.000');
    setContado('');
    setConfirmarBorrado(false);
    setAviso('Se cargó un día de ejemplo de Dulce Esquina.');
  };

  const empezarEnCero = () => {
    setMovimientos([]);
    setBase('');
    setContado('');
    setConfirmarBorrado(false);
    setAviso('Las cuentas quedaron en cero.');
  };

  const resumen = [
    `Cuentas de hoy en ${TIENDA.nombre}`,
    '',
    `Ventas: ${cop(c.ventas)}`,
    ...c.porMedio.filter((p) => p.total > 0).map((p) => `• ${p.medio}: ${cop(p.total)}`),
    `Gastos: ${cop(c.gastos)}`,
    `Quedan: ${cop(c.queda)}`,
    ...(c.fiado > 0 ? ['', `Fiado por cobrar: ${cop(c.fiado)}`, ...c.fiados.map((d) => `• ${d.nombre}: ${cop(d.total)}`)] : []),
    '',
    `Efectivo que debe haber en la caja: ${cop(c.esperado)}`,
    ...(contadoNum !== null && diferencia !== null
      ? [`Efectivo contado: ${cop(contadoNum)} (${diferencia === 0 ? 'cuadra' : diferencia > 0 ? `sobran ${cop(diferencia)}` : `faltan ${cop(-diferencia)}`})`]
      : []),
    '',
    `(Resumen de prueba hecho en la demo de ${BRAND.name})`,
  ].join('\n');

  const detalle = (m: Movimiento) => {
    const medio = m.medio.toLowerCase();
    if (m.tipo === 'gasto') return `gasto en ${medio}`;
    if (m.tipo === 'abono') return `pago de ${m.cliente} en ${medio}`;
    return m.medio === 'Fiado' ? `fiado a ${m.cliente}` : `venta en ${medio}`;
  };

  return (
    <>
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Apps y micro apps', href: '/apps' }, { label: 'Cuentas del día de ejemplo' }]} />

      <section className="section page demo cuentas" aria-labelledby="cuentas-title">
        <div className="container">
          <p className="demo__aviso">
            <strong>Ejemplo ilustrativo.</strong> {TIENDA.nombre} no es un negocio real. Lo que anotes se guarda solo en este
            navegador: no se envía a ningún servidor y desaparece si borras los datos del navegador.
          </p>

          <header className="demo__tienda cuentas__head">
            <div>
              <h1 id="cuentas-title" className="page__title">Cuentas del día</h1>
              <p className="demo__oficio">{TIENDA.nombre}, {TIENDA.oficio.toLowerCase()}</p>
            </div>
            <div className="cuentas__acciones">
              <button type="button" className="btn btn--secondary btn--sm" onClick={cargarEjemplo}>Cargar un día de ejemplo</button>
              {confirmarBorrado ? (
                <span className="cuentas__confirmar">
                  <button type="button" className="btn btn--secondary btn--sm cuentas__peligro" onClick={empezarEnCero}>Sí, borrar todo</button>
                  <button type="button" className="btn btn--quiet btn--sm" onClick={() => setConfirmarBorrado(false)}>Cancelar</button>
                </span>
              ) : (
                <button type="button" className="btn btn--quiet btn--sm" onClick={() => setConfirmarBorrado(true)} disabled={movimientos.length === 0 && base === ''}>
                  Empezar en cero
                </button>
              )}
            </div>
          </header>

          <dl className="cuentas__resumen" aria-label="Resumen de hoy">
            <div><dt>Ventas</dt><dd>{cop(c.ventas)}</dd></div>
            <div><dt>Gastos</dt><dd>{cop(c.gastos)}</dd></div>
            <div className="cuentas__queda"><dt>Quedan</dt><dd>{cop(c.queda)}</dd></div>
            <div><dt>Fiado por cobrar</dt><dd>{cop(c.fiado)}</dd></div>
          </dl>
          <p className="sr-only" aria-live="polite">{aviso}</p>

          <div className="demo__layout cuentas__layout">
            <div className="cuentas__principal">
              <form className="pedido cuentas__form" onSubmit={anotar} noValidate aria-labelledby={`${uid}-form-title`}>
                <h2 id={`${uid}-form-title`} className="demo__h2">Anotar</h2>

                <fieldset className="sim__group">
                  <legend>¿Qué pasó?</legend>
                  <div className="choices">
                    <label className="choice">
                      <input type="radio" name={`${uid}-tipo`} checked={tipo === 'venta'} onChange={() => setTipo('venta')} />
                      <span>Vendí</span>
                    </label>
                    <label className="choice">
                      <input type="radio" name={`${uid}-tipo`} checked={tipo === 'gasto'} onChange={() => setTipo('gasto')} />
                      <span>Gasté</span>
                    </label>
                  </div>
                </fieldset>

                {tipo === 'venta' && (
                  <div className="cuentas__rapida">
                    <p className="cuentas__rapida-titulo" id={`${uid}-rapida`}>Venta rápida</p>
                    <div className="demo__filtros" role="group" aria-labelledby={`${uid}-rapida`}>
                      {PRODUCTOS.slice(0, 6).map((p) => (
                        <button key={p.id} type="button" className="demo__filtro" onClick={() => ventaRapida(p.nombre, p.precio)}>
                          {p.nombre} <span className="cuentas__precio">{cop(p.precio)}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="field pedido__campo">
                  <label htmlFor={`${uid}-monto`}>Valor en pesos</label>
                  <input
                    id={`${uid}-monto`}
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={14}
                    placeholder="Ej.: 12.000"
                    value={montoTexto}
                    onChange={(e) => setMontoTexto(e.target.value)}
                    aria-invalid={errorMonto || undefined}
                    aria-describedby={errorMonto ? `${uid}-monto-error` : undefined}
                  />
                  {errorMonto && <p id={`${uid}-monto-error`} className="field__error">Escribe un valor mayor que cero, por ejemplo 12.000.</p>}
                </div>

                {tipo === 'gasto' && (
                  <div className="field pedido__campo">
                    <label htmlFor={`${uid}-categoria`}>¿En qué?</label>
                    <select id={`${uid}-categoria`} value={categoria} onChange={(e) => setCategoria(e.target.value as typeof categoria)}>
                      {CATEGORIAS_GASTO.map((cat) => <option key={cat}>{cat}</option>)}
                    </select>
                  </div>
                )}

                <div className="field pedido__campo">
                  <label htmlFor={`${uid}-concepto`}>Detalle <span>(opcional)</span></label>
                  <input id={`${uid}-concepto`} type="text" autoComplete="off" maxLength={MAX_TEXTO} value={concepto} onChange={(e) => setConcepto(e.target.value)} />
                </div>

                <fieldset className="sim__group">
                  <legend>{tipo === 'venta' ? '¿Cómo te pagaron?' : '¿Con qué pagaste?'}</legend>
                  <div className="choices">
                    {tipo === 'venta'
                      ? MEDIOS_VENTA.map((medio) => (
                        <label key={medio} className="choice">
                          <input type="radio" name={`${uid}-medio-venta`} checked={medioVenta === medio} onChange={() => setMedioVenta(medio)} />
                          <span>{medio === 'Fiado' ? 'Fiado (me paga después)' : medio}</span>
                        </label>
                      ))
                      : MEDIOS_PAGO.map((medio) => (
                        <label key={medio} className="choice">
                          <input type="radio" name={`${uid}-medio-gasto`} checked={medioGasto === medio} onChange={() => setMedioGasto(medio)} />
                          <span>{medio === 'Efectivo' ? 'Efectivo de la caja' : 'Transferencia'}</span>
                        </label>
                      ))}
                  </div>
                </fieldset>

                {tipo === 'venta' && medioVenta === 'Fiado' && (
                  <div className="field pedido__campo">
                    <label htmlFor={`${uid}-cliente`}>¿A quién le fiaste?</label>
                    <input
                      id={`${uid}-cliente`}
                      type="text"
                      autoComplete="off"
                      maxLength={MAX_CLIENTE}
                      value={cliente}
                      onChange={(e) => setCliente(e.target.value)}
                      aria-invalid={errorCliente || undefined}
                      aria-describedby={errorCliente ? `${uid}-cliente-error` : undefined}
                    />
                    {errorCliente && <p id={`${uid}-cliente-error`} className="field__error">Escribe el nombre para saber a quién cobrarle.</p>}
                  </div>
                )}

                <button type="submit" className="btn btn--primary btn--block btn--lg cuentas__anotar">
                  {tipo === 'venta' ? 'Anotar venta' : 'Anotar gasto'}
                </button>
              </form>

              <div className="cuentas__lista">
                <h2 className="demo__h2">Movimientos de hoy</h2>
                {movimientos.length === 0 ? (
                  <p className="pedido__vacio">Todavía no hay movimientos. Anota la primera venta o carga el día de ejemplo.</p>
                ) : (
                  <ul className="movimientos">
                    {movimientos.map((m) => (
                      <li key={m.id} className={`movimiento movimiento--${m.tipo}`}>
                        <div className="movimiento__info">
                          <p className="movimiento__concepto">{m.concepto}</p>
                          <p className="movimiento__meta">{m.hora}, {detalle(m)}</p>
                        </div>
                        <p className="movimiento__monto">{m.tipo === 'gasto' ? '−' : '+'}{cop(m.monto)}</p>
                        <button type="button" className="movimiento__borrar" onClick={() => borrar(m)} aria-label={`Borrar ${m.concepto}, ${cop(m.monto)}`}>
                          Borrar
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="cuentas__lateral">
              <section className="pedido" aria-labelledby={`${uid}-fiado-title`}>
                <h2 id={`${uid}-fiado-title`} className="demo__h2">Fiado</h2>
                {c.fiados.length === 0 ? (
                  <p className="pedido__vacio">Nadie te debe. Cuando anotes una venta fiada, aparece aquí con su botón para cobrar.</p>
                ) : (
                  <ul className="fiados">
                    {c.fiados.map((d) => (
                      <li key={clave(d.nombre)} className="fiado">
                        <p className="fiado__nombre"><span>{d.nombre}</span> <span className="pedido__monto">{cop(d.total)}</span></p>
                        <div className="fiado__acciones">
                          <a
                            className="btn btn--secondary btn--sm"
                            href={enlaceChat(`Hola ${d.nombre}, te escribe ${TIENDA.nombre}. Tienes pendiente ${cop(d.total)} de lo que llevaste fiado. Cuando puedas, me lo envías a la llave Bre-B ${TIENDA.llave}. Gracias.`)}
                            target="_blank"
                            rel="noopener noreferrer"
                            data-no-lead=""
                            onClick={() => track('demo_cuentas_cobrar')}
                            aria-label={`Cobrarle a ${d.nombre} por WhatsApp`}
                          >
                            <IconWhatsApp size={18} /> Cobrar
                          </a>
                          <button type="button" className="btn btn--quiet btn--sm" onClick={() => registrarPago(d.nombre, d.total, 'Efectivo')} aria-label={`${d.nombre} pagó en efectivo`}>
                            Pagó en efectivo
                          </button>
                          <button type="button" className="btn btn--quiet btn--sm" onClick={() => registrarPago(d.nombre, d.total, 'Transferencia')} aria-label={`${d.nombre} pagó por transferencia`}>
                            Pagó por transferencia
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="pedido" aria-labelledby={`${uid}-caja-title`}>
                <h2 id={`${uid}-caja-title`} className="demo__h2">Cierre de caja</h2>
                <div className="field pedido__campo">
                  <label htmlFor={`${uid}-base`}>Base con la que abriste <span>(efectivo)</span></label>
                  <input id={`${uid}-base`} type="text" inputMode="numeric" autoComplete="off" maxLength={14} placeholder="Ej.: 50.000" value={base} onChange={(e) => setBase(e.target.value)} />
                </div>
                <dl className="pedido__totales cuentas__caja">
                  <div><dt>Entró por Nequi, Bre-B y transferencias</dt><dd>{cop(c.transferencias)}</dd></div>
                  <div className="pedido__total"><dt>Efectivo que debe haber</dt><dd>{cop(c.esperado)}</dd></div>
                </dl>
                <div className="field">
                  <label htmlFor={`${uid}-contado`}>Efectivo que contaste</label>
                  <input id={`${uid}-contado`} type="text" inputMode="numeric" autoComplete="off" maxLength={14} value={contado} onChange={(e) => setContado(e.target.value)} aria-describedby={`${uid}-diferencia`} />
                </div>
                <p
                  id={`${uid}-diferencia`}
                  className={`cuentas__diferencia${diferencia === null ? '' : diferencia === 0 ? ' cuentas__diferencia--ok' : ' cuentas__diferencia--alerta'}`}
                  aria-live="polite"
                >
                  {diferencia === null && 'Cuenta el efectivo al cerrar y escríbelo aquí.'}
                  {diferencia === 0 && 'La caja cuadra.'}
                  {diferencia !== null && diferencia > 0 && `Sobran ${cop(diferencia)}. Revisa si falta anotar una venta.`}
                  {diferencia !== null && diferencia < 0 && `Faltan ${cop(-diferencia)}. Revisa si falta anotar un gasto.`}
                </p>

                <a
                  className="btn btn--primary btn--block btn--lg"
                  href={enlaceChat(resumen)}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-no-lead=""
                  onClick={() => track('demo_cuentas_resumen')}
                >
                  <IconWhatsApp size={20} /> Enviar el resumen por WhatsApp
                </a>
                <details className="pedido__vista">
                  <summary>Ver el resumen</summary>
                  <pre>{resumen}</pre>
                </details>
                <p className="form__note">WhatsApp se abre sin destinatario: tú eliges a quién mandarlo, por ejemplo a tu socio o a ti mismo.</p>
              </section>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--alt" aria-labelledby="kit-cuentas-title">
        <div className="container demo__kit">
          <header className="section__head">
            <h2 id="kit-cuentas-title">¿Quieres llevar así las cuentas de tu negocio?</h2>
            <p>
              Anotas cada venta en segundos desde el celular, sabes quién te debe y cierras la caja sin cuaderno. Va junto con tu
              tienda para vender por WhatsApp.
            </p>
          </header>
          <ul className="checks demo__incluye">
            <li><IconCheck size={16} /> Ventas y gastos del día, con Nequi, Bre-B, efectivo y fiado</li>
            <li><IconCheck size={16} /> Lista de quién te debe, con un mensaje de cobro listo para WhatsApp</li>
            <li><IconCheck size={16} /> Cierre de caja que te dice si sobra o falta efectivo</li>
            <li><IconCheck size={16} /> Tus productos y precios, los mismos de tu tienda</li>
          </ul>
          <div className="cuentas__ctas">
            <a
              className="btn btn--primary btn--lg"
              href={waLink(`Hola ${BRAND.name}, vi las cuentas del día de ejemplo y quiero algo así para mi negocio`)}
              target="_blank"
              rel="noopener noreferrer"
              data-cta=""
            >
              <IconWhatsApp size={20} /> Quiero mis cuentas así
            </a>
            <a className="btn btn--secondary btn--lg" href="/demo-tienda">Ver la tienda de ejemplo</a>
          </div>
        </div>
      </section>
    </>
  );
}
