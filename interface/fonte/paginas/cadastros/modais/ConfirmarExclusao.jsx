import { Modal } from '../../../componentes/Modal.jsx';
import { Formulario } from '../../../componentes/Formulario.jsx';
import { api } from '../../../servicos/cliente-api.js';
export function ConfirmarExclusao({
  c,
  excluir,
  definirExcluir,
  erro,
  ocupado,
  definirOcupado,
  definirErro,
  atualizar,
  avisar,
}) {
  return (
    <Modal
      titulo={`Excluir ${c.singular}`}
      subtitulo={
        'id_emp' in excluir
          ? excluir.nom_fan
          : 'id_bai' in excluir
            ? excluir.nom_bai
            : excluir.usuario.nom_usr
      }
      fechar={() => definirExcluir(null)}
    >
      <Formulario
        erro={erro}
        ocupado={ocupado}
        rotulo="Confirmar exclusão"
        enviar={async () => {
          definirOcupado(true);
          definirErro('');
          try {
            await api(
              'id_emp' in excluir
                ? '/empresas/' + excluir.id_emp
                : 'id_bai' in excluir
                  ? '/bairros/' + excluir.id_bai
                  : '/entregadores/' + excluir.id_ent,
              undefined,
              'DELETE',
            );
            definirExcluir(null);
            atualizar();
            avisar('Cadastro excluído da operação. Histórico preservado.');
          } catch (e) {
            definirErro(e.message);
          } finally {
            definirOcupado(false);
          }
        }}
      >
        <p className="form-linha">
          Tem certeza que deseja excluir o cadastro{' '}
          {'id_emp' in excluir
            ? excluir.nom_fan
            : 'id_bai' in excluir
              ? excluir.nom_bai
              : excluir.usuario.nom_usr}
          ?{' '}
          {'id_bai' in excluir
            ? 'O bairro será removido das novas chamadas e das listas de taxas de todas as lojas. Pedidos existentes e seus valores serão preservados.'
            : 'O acesso será bloqueado e o histórico preservado. Entregadores com caixa aberto, entregas em andamento ou pendências financeiras não podem ser excluídos.'}
        </p>
      </Formulario>
    </Modal>
  );
}
