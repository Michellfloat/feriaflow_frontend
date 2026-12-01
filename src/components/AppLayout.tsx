import { Outlet } from 'react-router-dom';
import { BarraDeNavegacao } from './NavBar';

export function AppLayout() {
  return (
    <div className="min-h-dvh">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:text-brand-fg">
        Pular para o conteúdo
      </a>
      <BarraDeNavegacao />
      <main id="conteudo" className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}