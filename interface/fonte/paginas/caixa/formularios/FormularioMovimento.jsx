import { useState } from 'react';
import { api } from '../../../servicos/cliente-api.js';
import { Modal } from '../../../componentes/Modal.jsx';
import { Formulario } from '../../../componentes/Formulario.jsx';
import { Campo } from '../../../componentes/Campo.jsx';
import { nomes } from '../configuracao-registro.js';
export function Lancar({ tipo, aberturas, sair, pronto }) {
  const [chave] = useState(() => crypto.randomUUID()),
    [erro, definirErro] = useState(''),
    [ocupado, definirOcupado] = useState(false);
  return (
    <Modal
      titulo={tipo === 'PARCIAL' ? 'Registrar acerto parcial' : 'Registrar troco'}
      fechar={sair}
    >
      <Formulario
        erro={erro}
        ocupado={ocupado}
        rotulo="Salvar lançamento"
        enviar={async (d) => {
          definirOcupado(true);
          try {
            await api('/caixa-registro/movimentos', {
              id_ab: d.id_ab,
              chave_idem: chave,
              tp_mov: tipo === 'PARCIAL' ? tipo : d.tp_mov,
              valores: {
                dinheiro: d.dinheiro,
                pix: d.pix ?? '0',
                cartao: d.cartao ?? '0',
                online: d.online ?? '0',
              },
              obs_mov: d.obs_mov,
            });
            pronto();
          } catch (e) {
            definirErro(e.message);
          } finally {
            definirOcupado(false);
          }
        }}
      >
        <label className="campo">
          <span>Entregador</span>
          <select name="id_ab" required>
            {aberturas.map((a) => (
              <option key={a.id_ab} value={a.id_ab}>
                {a.entregador.usuario.nom_usr}
              </option>
            ))}
          </select>
        </label>
        {tipo !== 'PARCIAL' && (
          <label className="campo">
            <span>Movimento de troco</span>
            <select name="tp_mov">
              <option value="TROCO_ENTRADA">Entregar troco ao motoboy</option>
              <option value="TROCO_SAIDA">Receber troco de volta</option>
            </select>
          </label>
        )}
        {(tipo === 'PARCIAL' ? Object.keys(nomes) : ['dinheiro']).map((k) => (
          <Campo key={k} nome={k} titulo={nomes[k]} tipo="number" passo="0.01" min="0" valor="0" />
        ))}
        <Campo nome="obs_mov" titulo="Observação / comprovante" />
        <p>
          Registros são preservados no histórico. Cartão, Pix e online representam conferência do
          pagamento direto à loja.
        </p>
      </Formulario>
    </Modal>
  );
}
