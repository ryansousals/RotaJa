import { useEffect, useState } from 'react';
import { api } from '../../../servicos/cliente-api.js';
import { Campo } from '../../../componentes/Campo.jsx';
import { Formulario } from '../../../componentes/Formulario.jsx';
import { Modal } from '../../../componentes/Modal.jsx';
import { Selecao } from '../../../componentes/Selecao.jsx';
export function EditarPedido({ p, administrador, fechar, pronto }) {
  const [bairros, definirBairros] = useState([]),
    [erro, definirErro] = useState(''),
    [ocupado, definirOcupado] = useState(false);
  useEffect(() => {
    api('/bairros')
      .then(definirBairros)
      .catch((e) => definirErro(e.message));
  }, []);
  return (
    <Modal
      titulo="Editar pedido"
      subtitulo="Alterações ficam registradas com seu usuário e motivo."
      fechar={fechar}
      largo
    >
      <Formulario
        ocupado={ocupado}
        erro={erro}
        rotulo="Salvar alterações"
        enviar={async (d) => {
          definirOcupado(true);
          definirErro('');
          try {
            await api(
              `/pedidos/${p.id_ped}`,
              {
                ...d,
                versao: p.versao,
              },
              'PATCH',
            );
            pronto();
          } catch (e) {
            definirErro(e.message);
          } finally {
            definirOcupado(false);
          }
        }}
      >
        <Campo titulo="Destinatário" nome="nom_dest" valor={p.nom_dest} />
        <Campo titulo="Telefone" nome="tel_dest" valor={p.tel_dest} />
        <Campo titulo="Rua" nome="log_dest" valor={p.log_dest} />
        <Campo titulo="Número" nome="num_dest" valor={p.num_dest} />
        <Campo titulo="Complemento" nome="cmp_dest" valor={p.cmp_dest ?? ''} obrigatorio={false} />
        <Campo titulo="Referência" nome="ref_dest" valor={p.ref_dest ?? ''} obrigatorio={false} />
        <Selecao titulo="Bairro" nome="id_bai" valor={p.id_bai}>
          {bairros
            .filter((b) => b.st_atv || b.id_bai === p.id_bai)
            .map((b) => (
              <option key={b.id_bai} value={b.id_bai}>
                {b.nom_bai}
              </option>
            ))}
        </Selecao>
        {administrador && (
          <>
            {p.st_pag === 'A_RECEBER' && (
              <Campo
                titulo="Total a recolher, incluindo entrega"
                nome="vlr_cobrar"
                tipo="number"
                passo="0.01"
                min="0"
                valor={p.vlr_cobrar}
              />
            )}
            <Campo
              titulo="Taxa de entrega"
              nome="vlr_tx"
              tipo="number"
              passo="0.01"
              min="0"
              valor={p.vlr_tx}
            />
            <Campo
              titulo="Ganho do entregador"
              nome="vlr_ganho_ent"
              tipo="number"
              passo="0.01"
              min="0"
              valor={p.vlr_ganho_ent}
            />
          </>
        )}
        <Campo titulo="Motivo da alteração (mínimo 10 caracteres)" nome="motivo" />
        <div className="aviso">
          Ao trocar o bairro, confira também a taxa e o ganho do entregador.
        </div>
      </Formulario>
    </Modal>
  );
}
