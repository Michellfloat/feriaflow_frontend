import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from './Button';

interface Props {
  pagina: number; // base 0
  totalPaginas: number;
  total: number;
  onMudar: (pagina: number) => void;
}

export function Paginacao({ pagina, totalPaginas, total, onMudar }: Props) {
  if (totalPaginas <= 1) {
    return <p className="px-1 text-sm text-muted">{total} {total === 1 ? 'registro' : 'registros'}</p>;
  }
  return (
    <nav aria-label="Paginação" className="flex items-center justify-between gap-3">
      <p className="text-sm text-muted">
        Página {pagina + 1} de {totalPaginas} · {total} registros
      </p>
      <div className="flex gap-2">
        <Button variante="secundario" tamanho="sm" disabled={pagina === 0} onClick={() => onMudar(pagina - 1)} aria-label="Página anterior">
          <ChevronLeft className="size-4" aria-hidden />
        </Button>
        <Button variante="secundario" tamanho="sm" disabled={pagina >= totalPaginas - 1} onClick={() => onMudar(pagina + 1)} aria-label="Próxima página">
          <ChevronRight className="size-4" aria-hidden />
        </Button>
      </div>
    </nav>
  );
}