import { useState } from 'react';
import { api } from '../../../servicos/cliente-api.js';
import { Campo } from '../../../componentes/Campo.jsx';
import { Formulario } from '../../../componentes/Formulario.jsx';
import { Modal } from '../../../componentes/Modal.jsx';

export function LancarVale({ abertura, sair, pronto }) {
  const [erro, definirErro] = useState(''),
    [ocupado, definirOcupado] = useState(false);
  async function salvar(d) {
    definirOcupado(true);
    definirErro('');
    try {
      await api('/vales', { id_ab: abertura.id_ab, ...d });
      await pronto();
    } catch (e) {
      definirErro(e.message);
    } finally {
      definirOcupado(false);
    }
  }
  return (
    <Modal titulo="Lançar vale" subtitulo={abertura.entregador.usuario.nom_usr} fechar={sair}>
      <Formulario erro={erro} ocupado={ocupado} rotulo="Lançar vale" enviar={salvar}>
        <Campo titulo="Valor do vale (R$)" nome="vlr_val" tipo="number" passo="0.01" min="0.01" />
        <Campo
          titulo="Motivo"
          nome="obs_val"
          obrigatorio={false}
          dica="Combustível, lanche, adiantamento…"
        />
      </Formulario>
    </Modal>
  );
}
