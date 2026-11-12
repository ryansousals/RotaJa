import { Modal } from '../../../componentes/Modal.jsx';
import { Formulario } from '../../../componentes/Formulario.jsx';
import { api } from '../../../servicos/cliente-api.js';
import { Campo } from '../../../componentes/Campo.jsx';
export function ConfirmarQuitacao({
  definirQuitar,
  erro,
  ocupado,
  definirOcupado,
  quitar,
  atualizar,
  definirErro,
}) {
  return (
    <Modal titulo="Validar quitação do caixa" fechar={() => definirQuitar(null)}>
      <Formulario
        erro={erro}
        ocupado={ocupado}
        rotulo="Confirmar quitação"
        enviar={async (d) => {
          definirOcupado(true);
          try {
            await api(`/caixas/${quitar.id_cx}/quitar`, d);
            definirQuitar(null);
            atualizar();
          } catch (e) {
            definirErro(e.message);
          } finally {
            definirOcupado(false);
          }
        }}
      >
        <Campo nome="ref_comprovante" titulo="Comprovante (mínimo 5 caracteres)" />
      </Formulario>
    </Modal>
  );
}
