import { Button } from './Button';
import { Modal } from './Modal';

interface Props {
  aberto: boolean;
  titulo: string;
  mensagem: string;
  confirmar: string;
  perigo?: boolean;
  carregando?: boolean;
  onConfirmar: () => void;
  onCancelar: () => void;
}

export function ConfirmDialog({ aberto, titulo, mensagem, confirmar, perigo = false, carregando = false, onConfirmar, onCancelar }: Props) {
  return (
    <Modal
      aberto={aberto}
      titulo={titulo}
      onFechar={onCancelar}
      largura="sm"
      rodape={
        <>
          <Button variante="secundario" onClick={onCancelar}>
            Voltar
          </Button>
          <Button variante={perigo ? 'perigo' : 'primario'} carregando={carregando} onClick={onConfirmar}>
            {confirmar}
          </Button>
        </>
      }
    >
      <p className="text-sm text-muted">{mensagem}</p>
    </Modal>
  );
}