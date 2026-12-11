import { useEffect, useState } from 'react';
import { api } from '../../../servicos/cliente-api.js';
import { eOperador } from '../../../dominio/permissoes.js';
import { Modal } from '../../../componentes/Modal.jsx';
import { Campo } from '../../../componentes/Campo.jsx';
import { Selecao } from '../../../componentes/Selecao.jsx';
import { Formulario } from '../../../componentes/Formulario.jsx';
import { horarioAtualFortaleza } from '../utilitarios/horario.js';
export function Abrir({ usuario, fechar, pronto }) {
  const [inicio] = useState(horarioAtualFortaleza);
  const [ent, definirEnt] = useState([]),
    [erro, definirErro] = useState(''),
    [ocupado, definirOcupado] = useState(false);
  useEffect(() => {
    if (eOperador(usuario))
      api('/entregadores')
        .then(definirEnt)
        .catch((e) => definirErro(e.message));
  }, [usuario]);
  return (
    <Modal titulo="Abertura de caixa" fechar={fechar}>
      <Formulario
        erro={erro}
        ocupado={ocupado}
        rotulo="Salvar abertura"
        enviar={async (d) => {
          definirOcupado(true);
          try {
            await api('/caixa-diario/abrir', {
              ...d,
              id_ent: eOperador(usuario) ? d.id_ent : usuario.entregador?.id_ent,
              dt_ab: new Date(d.dt_ab + '-03:00').toISOString(),
            });
            pronto();
          } catch (e) {
            definirErro(e.message);
          } finally {
            definirOcupado(false);
          }
        }}
      >
        {eOperador(usuario) ? (
          <Selecao titulo="Entregador" nome="id_ent">
            <option value="" disabled>
              Selecione
            </option>
            {ent
              .filter((e) => e.st_atv)
              .map((e) => (
                <option key={e.id_ent} value={e.id_ent}>
                  {e.usuario.nom_usr}
                </option>
              ))}
          </Selecao>
        ) : (
          <p>{usuario.nom_usr}</p>
        )}
        <Campo
          titulo="Início (horário de Fortaleza)"
          nome="dt_ab"
          tipo="datetime-local"
          passo="1"
          valor={inicio}
        />
        <Campo
          titulo="Valor da abertura"
          nome="vlr_ab"
          tipo="number"
          passo="0.01"
          min="0"
          valor="0"
        />
        <Campo titulo="Bag" nome="num_bag" obrigatorio={false} />
        <Campo titulo="Maquininha" nome="num_maq" obrigatorio={false} />
        <Campo titulo="Observações da abertura" nome="obs_ab" obrigatorio={false} />
      </Formulario>
    </Modal>
  );
}
