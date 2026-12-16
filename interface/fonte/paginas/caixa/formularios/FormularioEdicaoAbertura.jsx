import { useState } from 'react';
import { api } from '../../../servicos/cliente-api.js';
import { Campo } from '../../../componentes/Campo.jsx';
import { Formulario } from '../../../componentes/Formulario.jsx';
import { Modal } from '../../../componentes/Modal.jsx';

export function EditarAbertura({ abertura: a, sair, pronto }) {
  const [erro, definirErro] = useState(''),
    [ocupado, definirOcupado] = useState(false);
  async function salvar(d) {
    definirOcupado(true);
    definirErro('');
    try {
      await api('/caixa-registro/aberturas/' + a.id_ab, d, 'PUT');
      pronto();
    } catch (e) {
      definirErro(e.message);
    } finally {
      definirOcupado(false);
    }
  }
  return (
    <Modal titulo="Editar abertura" subtitulo={a.entregador.usuario.nom_usr} fechar={sair}>
      <Formulario erro={erro} ocupado={ocupado} rotulo="Salvar" enviar={salvar}>
        <Campo
          titulo="Valor da abertura"
          nome="vlr_ab"
          tipo="number"
          passo="0.01"
          min="0"
          valor={a.vlr_ab}
        />
        <Campo titulo="Bag" nome="num_bag" obrigatorio={false} valor={a.num_bag} />
        <Campo titulo="Maquininha" nome="num_maq" obrigatorio={false} valor={a.num_maq} />
        <Campo titulo="Observações" nome="obs_ab" obrigatorio={false} valor={a.obs_ab} />
      </Formulario>
    </Modal>
  );
}
