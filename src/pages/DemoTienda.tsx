import { useId, useMemo, useState } from 'react';
import { BRAND, waLink } from '../config';
import { track } from '../analytics';
import { Breadcrumbs } from '../components/Layout';
import { IconCheck, IconWhatsApp } from '../components/Icons';

/*
 * Demo del "kit para vender por WhatsApp" (D26 en docs/memoria/decisiones.md).
 * La tienda, los productos, los precios y la llave Bre-B son de EJEMPLO: no es un negocio real.
 * Todo corre en el navegador: no hay servidor, base de datos ni pagos. El pedido sale como texto en un enlace de
 * WhatsApp (React escapa todo lo que escribe el visitante y encodeURIComponent lo codifica en la URL).
 */

type Categoria = 'Tortas' | 'Postres' | 'Para llevar';
type Producto = { id: string; nombre: string; detalle: string; precio: number; categoria: Categoria };

const TIENDA = {
  nombre: 'Dulce Esquina',
  oficio: 'Repostería casera',
  zona: 'Chapinero y Teusaquillo, Bogotá',
  horario: 'Martes a domingo, de 10:00 a. m. a 7:00 p. m.',
  domicilio: 6000,
  llave: '@dulceesquina',
};

const PRODUCTOS: Producto[] = [
  { id: 'zanahoria', nombre: 'Torta de zanahoria', detalle: 'Porción con queso crema', precio: 9000, categoria: 'Tortas' },
  { id: 'chocolate', nombre: 'Torta de chocolate', detalle: 'Entera, 8 porciones. Pídela con un día de anticipación', precio: 68000, categoria: 'Tortas' },
  { id: 'cheesecake', nombre: 'Cheesecake de maracuyá', detalle: 'Porción', precio: 11000, categoria: 'Tortas' },
  { id: 'brownie', nombre: 'Brownie', detalle: 'Con nueces', precio: 6500, categoria: 'Postres' },
  { id: 'natas', nombre: 'Postre de natas', detalle: 'Vaso de 250 ml', precio: 8500, categoria: 'Postres' },
  { id: 'galletas', nombre: 'Galletas de avena', detalle: 'Paquete de 6', precio: 12000, categoria: 'Postres' },
  { id: 'cafe', nombre: 'Café de origen', detalle: 'Bolsa de 250 g, molido', precio: 28000, categoria: 'Para llevar' },
  { id: 'chocolate-mesa', nombre: 'Chocolate de mesa', detalle: 'Pastilla de 500 g', precio: 14000, categoria: 'Para llevar' },
];

const CATEGORIAS: ('Todo' | Categoria)[] = ['Todo', 'Tortas', 'Postres', 'Para llevar'];

type Entrega = 'domicilio' | 'recoger';
type Pago = 'Bre-B' | 'Nequi' | 'Efectivo';
const PAGOS: { id: Pago; texto: string }[] = [
  { id: 'Bre-B', texto: 'Bre-B (llave)' },
  { id: 'Nequi', texto: 'Nequi' },
  { id: 'Efectivo', texto: 'Efectivo al recibir' },
];

/** Pesos colombianos con punto de miles. Se arma a mano para que el servidor y el navegador escriban lo mismo. */
const cop = (n: number) => '$' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

const MAX_CANTIDAD = 20;
const MAX_TEXTO = 120;

export default function DemoTienda() {
  const [filtro, setFiltro] = useState<(typeof CATEGORIAS)[number]>('Todo');
  const [cantidades, setCantidades] = useState<Record<string, number>>({});
  const [entrega, setEntrega] = useState<Entrega>('domicilio');
  const [barrio, setBarrio] = useState('');
  const [nombre, setNombre] = useState('');
  const [nota, setNota] = useState('');
  const [pago, setPago] = useState<Pago>('Bre-B');
  const [intento, setIntento] = useState(false);
  const [copia, setCopia] = useState<'' | 'ok' | 'manual'>('');
  const uid = useId();

  const lineas = useMemo(
    () => PRODUCTOS.filter((p) => (cantidades[p.id] ?? 0) > 0).map((p) => ({ ...p, cantidad: cantidades[p.id] })),
    [cantidades],
  );
  const unidades = lineas.reduce((s, l) => s + l.cantidad, 0);
  const subtotal = lineas.reduce((s, l) => s + l.cantidad * l.precio, 0);
  const envio = entrega === 'domicilio' && lineas.length > 0 ? TIENDA.domicilio : 0;
  const total = subtotal + envio;

  const faltaProducto = lineas.length === 0;
  const faltaBarrio = entrega === 'domicilio' && barrio.trim() === '';
  const listo = !faltaProducto && !faltaBarrio;

  const mensaje = [
    `Hola ${TIENDA.nombre}, quiero hacer este pedido:`,
    '',
    ...lineas.map((l) => `• ${l.cantidad} × ${l.nombre}: ${cop(l.cantidad * l.precio)}`),
    '',
    `Subtotal: ${cop(subtotal)}`,
    ...(entrega === 'domicilio' ? [`Domicilio: ${cop(envio)}`] : []),
    `Total: ${cop(total)}`,
    '',
    entrega === 'domicilio' ? `Entrega: domicilio en ${barrio.trim() || '(falta el barrio)'}` : 'Entrega: paso a recogerlo',
    `Pago: ${PAGOS.find((p) => p.id === pago)!.texto}`,
    ...(nombre.trim() ? [`A nombre de: ${nombre.trim()}`] : []),
    ...(nota.trim() ? [`Nota: ${nota.trim()}`] : []),
    '',
    `(Pedido de prueba hecho en la tienda de ejemplo de ${BRAND.name})`,
  ].join('\n');

  const cambiar = (id: string, delta: number) =>
    setCantidades((c) => {
      const n = Math.min(MAX_CANTIDAD, Math.max(0, (c[id] ?? 0) + delta));
      const next = { ...c, [id]: n };
      if (n === 0) delete next[id];
      return next;
    });

  const copiarLlave = async () => {
    try {
      await navigator.clipboard.writeText(TIENDA.llave);
      setCopia('ok');
    } catch {
      setCopia('manual');
    }
  };

  const errorBarrio = intento && faltaBarrio;
  const visibles = PRODUCTOS.filter((p) => filtro === 'Todo' || p.categoria === filtro);

  return (
    <>
      <Breadcrumbs items={[{ label: 'Inicio', href: '/' }, { label: 'Apps y micro apps', href: '/apps' }, { label: 'Tienda de ejemplo' }]} />

      <section className="section page demo" aria-labelledby="demo-title">
        <div className="container">
          <p className="demo__aviso">
            <strong>Ejemplo ilustrativo.</strong> {TIENDA.nombre} no es un negocio real: los productos, los precios y la llave de pago
            son de muestra. Así se vería la tienda de tu negocio con el kit para vender por WhatsApp.
          </p>

          <header className="demo__tienda">
            <h1 id="demo-title" className="page__title">{TIENDA.nombre}</h1>
            <p className="demo__oficio">{TIENDA.oficio}</p>
            <dl className="demo__datos">
              <div><dt>Entregas</dt><dd>{TIENDA.zona}</dd></div>
              <div><dt>Horario</dt><dd>{TIENDA.horario}</dd></div>
              <div><dt>Domicilio</dt><dd>{cop(TIENDA.domicilio)}</dd></div>
            </dl>
          </header>

          <div className="demo__layout">
            <div className="demo__catalogo">
              <h2 className="demo__h2">Catálogo</h2>
              <div className="demo__filtros" role="group" aria-label="Filtrar el catálogo">
                {CATEGORIAS.map((c) => (
                  <button key={c} type="button" className="demo__filtro" aria-pressed={filtro === c} onClick={() => setFiltro(c)}>
                    {c}
                  </button>
                ))}
              </div>
              <ul className="demo__productos">
                {visibles.map((p) => {
                  const n = cantidades[p.id] ?? 0;
                  return (
                    <li key={p.id} className="producto">
                      <div className="producto__info">
                        <h3 className="producto__nombre">{p.nombre}</h3>
                        <p className="producto__detalle">{p.detalle}</p>
                      </div>
                      <p className="producto__precio">{cop(p.precio)}</p>
                      <div className="stepper" role="group" aria-label={`Cantidad de ${p.nombre}`}>
                        <button type="button" onClick={() => cambiar(p.id, -1)} disabled={n === 0} aria-label={`Quitar uno de ${p.nombre}`}>
                          <span aria-hidden="true">−</span>
                        </button>
                        <output aria-label={`${n} en el pedido`}>{n}</output>
                        <button type="button" onClick={() => cambiar(p.id, 1)} disabled={n >= MAX_CANTIDAD} aria-label={`Agregar uno de ${p.nombre}`}>
                          <span aria-hidden="true">+</span>
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            <aside className="pedido" id="pedido" aria-labelledby="pedido-title">
              <h2 id="pedido-title" className="demo__h2">Tu pedido</h2>

              {faltaProducto ? (
                <p className="pedido__vacio">Todavía no has agregado productos. Usa el botón + del catálogo.</p>
              ) : (
                <ul className="pedido__lineas">
                  {lineas.map((l) => (
                    <li key={l.id}>
                      <span>{l.cantidad} × {l.nombre}</span>
                      <span className="pedido__monto">{cop(l.cantidad * l.precio)}</span>
                    </li>
                  ))}
                </ul>
              )}

              <fieldset className="sim__group">
                <legend>¿Cómo lo recibes?</legend>
                <div className="choices">
                  <label className="choice">
                    <input type="radio" name={`${uid}-entrega`} checked={entrega === 'domicilio'} onChange={() => setEntrega('domicilio')} />
                    <span>Domicilio ({cop(TIENDA.domicilio)})</span>
                  </label>
                  <label className="choice">
                    <input type="radio" name={`${uid}-entrega`} checked={entrega === 'recoger'} onChange={() => setEntrega('recoger')} />
                    <span>Paso a recogerlo</span>
                  </label>
                </div>
              </fieldset>

              {entrega === 'domicilio' && (
                <div className="field pedido__campo">
                  <label htmlFor={`${uid}-barrio`}>Barrio y dirección</label>
                  <input
                    id={`${uid}-barrio`}
                    type="text"
                    autoComplete="street-address"
                    maxLength={MAX_TEXTO}
                    value={barrio}
                    onChange={(e) => setBarrio(e.target.value)}
                    aria-invalid={errorBarrio || undefined}
                    aria-describedby={errorBarrio ? `${uid}-barrio-error` : undefined}
                  />
                  {errorBarrio && <p id={`${uid}-barrio-error`} className="field__error">Escribe el barrio para calcular la entrega.</p>}
                </div>
              )}

              <fieldset className="sim__group">
                <legend>¿Cómo pagas?</legend>
                <div className="choices">
                  {PAGOS.map((p) => (
                    <label key={p.id} className="choice">
                      <input type="radio" name={`${uid}-pago`} checked={pago === p.id} onChange={() => setPago(p.id)} />
                      <span>{p.texto}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              {pago === 'Bre-B' && (
                <div className="llave">
                  <p className="llave__titulo">Llave Bre-B de la tienda</p>
                  <div className="llave__fila">
                    <code className="llave__valor">{TIENDA.llave}</code>
                    <button type="button" className="btn btn--secondary btn--sm" onClick={copiarLlave}>Copiar llave</button>
                  </div>
                  <p className="llave__nota" aria-live="polite">
                    {copia === 'ok' && 'Llave copiada. Pégala en la app de tu banco. '}
                    {copia === 'manual' && 'Tu navegador no dejó copiar: selecciona la llave y cópiala a mano. '}
                    Es una llave de ejemplo y no recibe pagos.
                  </p>
                </div>
              )}

              <div className="field pedido__campo">
                <label htmlFor={`${uid}-nombre`}>Tu nombre <span>(opcional)</span></label>
                <input id={`${uid}-nombre`} type="text" autoComplete="given-name" maxLength={60} value={nombre} onChange={(e) => setNombre(e.target.value)} />
              </div>
              <div className="field pedido__campo">
                <label htmlFor={`${uid}-nota`}>Nota para la tienda <span>(opcional)</span></label>
                <input id={`${uid}-nota`} type="text" maxLength={MAX_TEXTO} value={nota} onChange={(e) => setNota(e.target.value)} />
              </div>

              <dl className="pedido__totales">
                <div><dt>Subtotal</dt><dd>{cop(subtotal)}</dd></div>
                {entrega === 'domicilio' && <div><dt>Domicilio</dt><dd>{cop(envio)}</dd></div>}
                <div className="pedido__total"><dt>Total</dt><dd>{cop(total)}</dd></div>
              </dl>

              <div data-cta="">
                {listo ? (
                  <a
                    className="btn btn--primary btn--block btn--lg"
                    href={waLink(mensaje)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => track('demo_pedido_whatsapp', { unidades, total, entrega, pago })}
                  >
                    <IconWhatsApp size={20} /> Enviar pedido por WhatsApp
                  </a>
                ) : (
                  <button type="button" className="btn btn--primary btn--block btn--lg" onClick={() => setIntento(true)} aria-describedby={`${uid}-falta`}>
                    <IconWhatsApp size={20} /> Enviar pedido por WhatsApp
                  </button>
                )}
                <p id={`${uid}-falta`} className="pedido__falta" aria-live="polite">
                  {intento && faltaProducto && 'Agrega al menos un producto para enviar el pedido.'}
                  {intento && !faltaProducto && faltaBarrio && 'Falta el barrio para la entrega.'}
                </p>
              </div>

              <details className="pedido__vista">
                <summary>Ver el mensaje que llega al chat</summary>
                <pre>{mensaje}</pre>
              </details>
              <p className="form__note">En esta demo el mensaje llega al WhatsApp de {BRAND.name}, no a una tienda real.</p>
              <p className="sr-only" aria-live="polite">{unidades === 0 ? '' : `Pedido: ${unidades} productos, total ${cop(total)}.`}</p>
            </aside>
          </div>
        </div>
      </section>

      <section className="section section--alt" aria-labelledby="kit-title">
        <div className="container demo__kit">
          <header className="section__head">
            <h2 id="kit-title">¿Quieres una tienda así para tu negocio?</h2>
            <p>
              Tus clientes eligen, ven el total y te mandan el pedido completo por WhatsApp. Tú respondes un solo mensaje en vez
              de diez preguntas.
            </p>
          </header>
          <ul className="checks demo__incluye">
            <li><IconCheck size={16} /> Catálogo con tus productos, fotos y precios en pesos</li>
            <li><IconCheck size={16} /> Pedido armado con cantidades, total y domicilio</li>
            <li><IconCheck size={16} /> Tu llave Bre-B o tu Nequi con botón para copiar</li>
            <li><IconCheck size={16} /> Zonas de entrega, horario y un enlace para tu bio de Instagram</li>
          </ul>
          <a
            className="btn btn--primary btn--lg demo__cta"
            href={waLink(`Hola ${BRAND.name}, vi la tienda de ejemplo y quiero una para mi negocio`)}
            target="_blank"
            rel="noopener noreferrer"
            data-cta=""
          >
            <IconWhatsApp size={20} /> Quiero una tienda así
          </a>
        </div>
      </section>
    </>
  );
}
