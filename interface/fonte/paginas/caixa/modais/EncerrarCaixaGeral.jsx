import { Modal } from '../../../componentes/Modal.jsx';
import { Formulario } from '../../../componentes/Formulario.jsx';
import { api } from '../../../servicos/cliente-api.js';
import { Campo } from '../../../componentes/Campo.jsx';
export function EncerrarCaixaGeral({
  dia,
  definirGeral,
  erro,
  ocupado,
  definirOcupado,
  definirAba,
  atualizar,
  definirErro,
}) {
  return (
    <Modal
      titulo="Encerrar caixa geral"
      subtitulo={`Todos os entregadores · ${dia}`}
      fechar={() => definirGeral(false)}
    >
      <Formulario
        erro={erro}
        ocupado={ocupado}
        rotulo="Confirmar encerramento geral"
        enviar={async (d) => {
          definirOcupado(true);
          try {
            await api('/caixa-registro/geral/fechar', {
              dia,
              ...d,
            });
            definirGeral(false);
            definirAba('geral-concluido');
            atualizar();
          } catch (e) {
            definirErro(e.message);
          } finally {
            definirOcupado(false);
          }
        }}
      >
        <p>
          Os totais serão arquivados. O servidor verificará os caixas de toda a operação antes de
          encerrar.
        </p>
        <Campo titulo="Observações do encerramento" nome="observacoes" />
      </Formulario>
    </Modal>
  );
}
