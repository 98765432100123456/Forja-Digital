// Entrada para prerenderizar el HTML en la compilación (SEO, vista previa y primera pintura rápida).
import { StrictMode, type ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import Layout from './components/Layout';
import Home from './pages/Home';
import Gracias from './pages/Gracias';
import Privacidad from './pages/Privacidad';
import Terminos from './pages/Terminos';
import Plantillas from './pages/Plantillas';
import Apps from './pages/Apps';
import DemoTienda from './pages/DemoTienda';
import DemoCuentas from './pages/DemoCuentas';
import DemoVisitaSanitaria from './pages/DemoVisitaSanitaria';
import DemoPrimerEmpleo from './pages/DemoPrimerEmpleo';
import DemoAvisoFacturacion from './pages/DemoAvisoFacturacion';
import DemoPrecios2027 from './pages/DemoPrecios2027';
import Reembolsos from './pages/Reembolsos';
import Cookies from './pages/Cookies';
import NotFound from './pages/NotFound';
import Servicio from './pages/Servicio';

const PAGES: Record<string, () => ReactNode> = {
  'index.html': () => <Home />,
  'gracias.html': () => <Gracias />,
  'privacidad.html': () => <Privacidad />,
  '404.html': () => <NotFound />,
  'terminos.html': () => <Terminos />,
  'plantillas-canva.html': () => <Plantillas />,
  'apps.html': () => <Apps />,
  'demo-tienda.html': () => <DemoTienda />,
  'demo-cuentas.html': () => <DemoCuentas />,
  'demo-visita-sanitaria.html': () => <DemoVisitaSanitaria />,
  'demo-primer-empleo.html': () => <DemoPrimerEmpleo />,
  'demo-aviso-facturacion.html': () => <DemoAvisoFacturacion />,
  'demo-precios-2027.html': () => <DemoPrecios2027 />,
  'reembolsos.html': () => <Reembolsos />,
  'cookies.html': () => <Cookies />,
  'paginas-web.html': () => <Servicio id="paginas-web" />,
  'diseno-para-redes.html': () => <Servicio id="diseno-para-redes" />,
  'bases-de-datos.html': () => <Servicio id="bases-de-datos" />,
  'seguridad-y-soporte.html': () => <Servicio id="seguridad-y-soporte" />,
};

export function render(file: string) {
  const page = PAGES[file];
  if (!page) throw new Error(`Página sin prerenderizar: ${file}`);
  return renderToString(
    <StrictMode>
      <Layout>{page()}</Layout>
    </StrictMode>,
  );
}

export const files = Object.keys(PAGES);
