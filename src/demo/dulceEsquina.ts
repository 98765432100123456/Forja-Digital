/*
 * Negocio de EJEMPLO que comparten las demos del kit para vender por WhatsApp (D26 y D27 en docs/memoria/decisiones.md).
 * Dulce Esquina no existe: los productos, los precios y la llave Bre-B son de muestra.
 */

export type Categoria = 'Tortas' | 'Postres' | 'Para llevar';
export type Producto = { id: string; nombre: string; detalle: string; precio: number; categoria: Categoria };

export const TIENDA = {
  nombre: 'Dulce Esquina',
  oficio: 'Repostería casera',
  zona: 'Chapinero y Teusaquillo, Bogotá',
  horario: 'Martes a domingo, de 10:00 a. m. a 7:00 p. m.',
  domicilio: 6000,
  llave: '@dulceesquina',
};

export const PRODUCTOS: Producto[] = [
  { id: 'zanahoria', nombre: 'Torta de zanahoria', detalle: 'Porción con queso crema', precio: 9000, categoria: 'Tortas' },
  { id: 'chocolate', nombre: 'Torta de chocolate', detalle: 'Entera, 8 porciones. Pídela con un día de anticipación', precio: 68000, categoria: 'Tortas' },
  { id: 'cheesecake', nombre: 'Cheesecake de maracuyá', detalle: 'Porción', precio: 11000, categoria: 'Tortas' },
  { id: 'brownie', nombre: 'Brownie', detalle: 'Con nueces', precio: 6500, categoria: 'Postres' },
  { id: 'natas', nombre: 'Postre de natas', detalle: 'Vaso de 250 ml', precio: 8500, categoria: 'Postres' },
  { id: 'galletas', nombre: 'Galletas de avena', detalle: 'Paquete de 6', precio: 12000, categoria: 'Postres' },
  { id: 'cafe', nombre: 'Café de origen', detalle: 'Bolsa de 250 g, molido', precio: 28000, categoria: 'Para llevar' },
  { id: 'chocolate-mesa', nombre: 'Chocolate de mesa', detalle: 'Pastilla de 500 g', precio: 14000, categoria: 'Para llevar' },
];

/** Pesos colombianos con punto de miles. Se arma a mano para que el servidor y el navegador escriban lo mismo. */
export const cop = (n: number) => (n < 0 ? '-' : '') + '$' + String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
