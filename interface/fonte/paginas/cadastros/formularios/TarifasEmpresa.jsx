import { useEffect, useState } from 'react';
import { api } from '../../../servicos/cliente-api.js';
import { Campo } from '../../../componentes/Campo.jsx';
import { Formulario } from '../../../componentes/Formulario.jsx';
import { Modal } from '../../../componentes/Modal.jsx';
import { Selecao } from '../../../componentes/Selecao.jsx';
export function TarifasEmpresa({ empresa, fechar }) {
  const [bairros, definirBairros] = useState([]);
  const [erro, definirErro] = useState(''),
    [mensagem, definirMensagem] = useState(''),
    [ocupado, definirOcupado] = useState(false),
    [bairro, definirBairro] = useState('');
  const carregar = () => api(`/empresas/${empresa.id_emp}/tarifas`).then(definirBairros);
  useEffect(() => {
    carregar().catch((e) => definirErro(e.message));
  }, [empresa.id_emp]);
  const b = bairros.find((b) => b.id_bai === bairro);
  return (
    <Modal
      titulo={`Taxas · ${empresa.nom_fan}`}
      subtitulo="Todos os bairros estão disponíveis. Personalize os valores desta loja."
      fechar={fechar}
    >
      <Selecao
        titulo="Bairro"
        nome="bairro_tarifa"
        mudar={(v) => {
          definirBairro(v);
          definirMensagem('');
        }}
      >
        <option value="" disabled>
          Selecione um bairro
        </option>
        {bairros.map((b) => (
          <option key={b.id_bai} value={b.id_bai}>
            {b.nom_bai}
            {b.st_atv ? '' : ' (inativo)'}
          </option>
        ))}
      </Selecao>
      {b && (
        <Formulario
          key={b.id_bai}
          ocupado={ocupado}
          erro={erro}
          rotulo="Salvar taxas da loja"
          enviar={async (d) => {
            definirOcupado(true);
            definirErro('');
            definirMensagem('');
            try {
              await api(
                `/empresas/${empresa.id_emp}/tarifas/${b.id_bai}`,
                {
                  ...d,
                  vlr_tx_ret: d.vlr_tx_ent,
                },
                'PUT',
              );
              await carregar();
              definirMensagem(
                'Taxas desta loja atualizadas. Pedidos existentes foram preservados.',
              );
            } catch (e) {
              definirErro(e.message);
            } finally {
              definirOcupado(false);
            }
          }}
        >
          <div className="aviso">
            {b.personalizada ? 'Taxa específica desta loja.' : 'Usando a taxa padrão do bairro.'}
          </div>
          <Campo
            titulo="Taxa de entrega (R$)"
            nome="vlr_tx_ent"
            tipo="number"
            min="0"
            passo="0.01"
            valor={b.vlr_tx_ent}
          />
          <p className="aviso">Com retorno, o total é o dobro da taxa definida acima.</p>
        </Formulario>
      )}
      {mensagem && (
        <p role="status" className="aviso">
          {mensagem}
        </p>
      )}
      {!b && erro && <p role="alert">{erro}</p>}
    </Modal>
  );
}
