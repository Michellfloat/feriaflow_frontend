import { Link } from 'react-router-dom';
import { EstadoVazio } from '../components/ui/feedback';

export default function NaoEncontradaPage() {
  return (
    <div className="mx-auto max-w-md pt-16">
      <EstadoVazio
        titulo="Página não encontrada"
        descricao="O endereço não existe ou você não tem acesso a ele."
        acao={
          <Link to="/inicio" className="font-medium text-brand hover:underline">
            Ir para o início
          </Link>
        }
      />
    </div>
  );
}