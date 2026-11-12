import { useEffect, useState } from 'react';
import { api } from '../../../servicos/cliente-api.js';
import { eOperador } from '../../../dominio/permissoes.js';
import { Campo } from '../../../componentes/Campo.jsx';
import { Formulario } from '../../../componentes/Formulario.jsx';
import { Modal } from '../../../componentes/Modal.jsx';
import { Selecao } from '../../../componentes/Selecao.jsx';
import { hoje } from '../periodo.js';
export function GerarFechamento({ tipo, usuario, fechar, pronto }) {
  const [ent, definirEnt] = useState([]),
    [emp, definirEmp] = useState([]),
    [erro, definirErro] = useState(''),
    [ocupado, definirOcupado] = useState(false);
  const op = eOperador(usuario);
  useEffect(() => {
    if (op)
      Promise.all([api('/entregadores?caixa_aberto=true'), api('/empresas')])
        .then(([e, l]) => {
          definirEnt(e);
          definirEmp(l);
        })
        .catch((e) => definirErro(e.message));
  }, [op]);
  return (
    <Modal
      titulo={tipo === 'caixas' ? 'Fechar caixa do entregador' : 'Gerar repasse à loja'}
      subtitulo="Informe um período já encerrado. Pedidos só entram em um fechamento."
      fechar={fechar}
    >
      <Formulario
        erro={erro}
        ocupado={ocupado}
        rotulo="Gerar fechamento"
        enviar={async (d) => {
          definirOcupado(true);
          definirErro('');
          try {
            const inicio = new Date(d.dt_ini).toISOString(),
              fim = new Date(d.dt_fim).toISOString();
            await api(tipo === 'caixas' ? '/caixas/fechar' : '/repasses', {
              ...(tipo === 'caixas'
                ? {
                    id_ent: op ? d.id_ent : usuario.entregador?.id_ent,
                  }
                : {
                    id_emp: d.id_emp,
                  }),
              dt_ini: inicio,
              dt_fim: fim,
            });
            pronto();
          } catch (e) {
            definirErro(e.message);
          } finally {
            definirOcupado(false);
          }
        }}
      >
        {op &&
          (tipo === 'caixas' ? (
            <Selecao titulo="Entregador" nome="id_ent">
              <option value="" disabled>
                Selecione o entregador
              </option>
              {ent.map((e) => (
                <option key={e.id_ent} value={e.id_ent}>
                  {e.usuario.nom_usr}
                </option>
              ))}
            </Selecao>
          ) : (
            <Selecao titulo="Empresa" nome="id_emp">
              <option value="" disabled>
                Selecione a empresa
              </option>
              {emp.map((e) => (
                <option key={e.id_emp} value={e.id_emp}>
                  {e.nom_fan}
                </option>
              ))}
            </Selecao>
          ))}
        <Campo
          titulo="Início do período (horário desta máquina)"
          nome="dt_ini"
          tipo="datetime-local"
          passo="1"
          valor={hoje() + 'T00:00'}
        />
        <Campo
          titulo="Fim exclusivo (horário desta máquina)"
          nome="dt_fim"
          tipo="datetime-local"
          passo="1"
        />
        <div className="aviso">
          O início é inclusivo e o fim é exclusivo. Para fechar o dia inteiro, use 00:00 do dia
          seguinte como fim.
        </div>
      </Formulario>
    </Modal>
  );
}
