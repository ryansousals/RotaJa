import { Modal } from '../../../componentes/Modal.jsx';
import { Formulario } from '../../../componentes/Formulario.jsx';
import { api } from '../../../servicos/cliente-api.js';
import { Campo } from '../../../componentes/Campo.jsx';
export function ConfirmarPrestacao({
  quitar,
  definirQuitar,
  erro,
  ocupado,
  definirOcupado,
  definirErro,
  atualizar,
  avisar,
}) {
  return (
    <Modal
      titulo="Confirmar prestação de contas"
      subtitulo={quitar.nome}
      fechar={() => definirQuitar(null)}
    >
      <Formulario
        erro={erro}
        ocupado={ocupado}
        rotulo="Confirmar quitação"
        enviar={async (d) => {
          definirOcupado(true);
          definirErro('');
          try {
            await api(quitar.rota, d);
            definirQuitar(null);
            atualizar();
            avisar('Quitação registrada.');
          } catch (e) {
            definirErro(e.message);
          } finally {
            definirOcupado(false);
          }
        }}
      >
        <div className="aviso">
          Confirme que o acerto financeiro foi realizado. Esta ação registra a conferência; não faz
          transferência bancária.
        </div>
        <Campo titulo="Referência do comprovante (mínimo 5 caracteres)" nome="ref_comprovante" />
      </Formulario>
    </Modal>
  );
}
