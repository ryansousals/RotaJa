import { useState } from 'react';
import { api } from '../../../servicos/cliente-api.js';
import { Campo } from '../../../componentes/Campo.jsx';
import { Formulario } from '../../../componentes/Formulario.jsx';
import { Modal } from '../../../componentes/Modal.jsx';
import { Selecao } from '../../../componentes/Selecao.jsx';
import { hojeRel } from '../../../utilitarios/periodo-relatorio.js';

export function CriarValeAvulso({ entregadores, sair, pronto }) {
  const [erro, definirErro] = useState(''),
    [ocupado, definirOcupado] = useState(false);
  async function salvar(d) {
    definirOcupado(true);
    definirErro('');
    try {
      await api('/vales/avulso', d);
      pronto();
    } catch (e) {
      definirErro(e.message);
    } finally {
      definirOcupado(false);
    }
  }
  return (
    <Modal
      titulo="Criar vale avulso"
      subtitulo="Entra no repasse, sem mexer no caixa do dia"
      fechar={sair}
    >
      <Formulario erro={erro} ocupado={ocupado} rotulo="Salvar vale" enviar={salvar}>
        <Selecao titulo="Entregador" nome="id_ent">
          <option value="" disabled>
            Selecione
          </option>
          {entregadores.map((e) => (
            <option key={e.id_ent} value={e.id_ent}>
              {e.usuario.nom_usr}
            </option>
          ))}
        </Selecao>
        <Selecao titulo="Tipo de vale" nome="tp_val" valor="VALE">
          <option value="VALE">Débito (desconta do repasse)</option>
          <option value="CREDITO">Crédito (soma no repasse)</option>
        </Selecao>
        <Campo titulo="Valor (R$)" nome="vlr_val" tipo="number" passo="0.01" min="0.01" />
        <Campo titulo="Data de desconto" nome="dia" tipo="date" valor={hojeRel()} />
        <Campo titulo="Descrição" nome="obs_val" obrigatorio={false} />
      </Formulario>
    </Modal>
  );
}
