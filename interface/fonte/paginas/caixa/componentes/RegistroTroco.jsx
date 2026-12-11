import { useEffect, useState } from 'react';
import { Eye, HandCoins, Pencil, Plus, Search } from 'lucide-react';
import { api } from '../../../servicos/cliente-api.js';
import { data, reais } from '../../../utilitarios/formatacao.js';
import { hojeRel } from '../../../utilitarios/periodo-relatorio.js';
import { Modal } from '../../../componentes/Modal.jsx';
import { Formulario } from '../../../componentes/Formulario.jsx';
import { Campo } from '../../../componentes/Campo.jsx';
import { Selecao } from '../../../componentes/Selecao.jsx';

// Troco total separado pela central. Cada entrega a um entregador desconta do restante.
export function RegistroTroco({ pendentes, atualizarCaixa }) {
  const [inicio, definirInicio] = useState(hojeRel()),
    [fim, definirFim] = useState(hojeRel()),
    [lista, definirLista] = useState([]),
    [rev, definirRev] = useState(0),
    [erro, definirErro] = useState(''),
    [ocupado, definirOcupado] = useState(false),
    [edicao, definirEdicao] = useState(null),
    [entrega, definirEntrega] = useState(null),
    [visto, definirVisto] = useState(null);
  const recarregar = () => definirRev((x) => x + 1);
  useEffect(() => {
    api('/trocos?' + new URLSearchParams({ inicio, fim }))
      .then((l) => {
        definirLista(l);
        definirErro('');
      })
      .catch((e) => definirErro(e.message));
  }, [rev]);
  async function salvar(rota, corpo, pronto, metodo) {
    definirOcupado(true);
    definirErro('');
    try {
      await api(rota, corpo, metodo);
      pronto();
      recarregar();
    } catch (e) {
      definirErro(e.message);
    } finally {
      definirOcupado(false);
    }
  }
  return (
    <>
      <div className="periodo-bar">
        <input
          aria-label="De"
          type="date"
          value={inicio}
          onChange={(e) => definirInicio(e.target.value)}
        />
        <input
          aria-label="Até"
          type="date"
          value={fim}
          onChange={(e) => definirFim(e.target.value)}
        />
        <button className="btn" aria-label="Buscar trocos" onClick={recarregar}>
          <Search size={16} />
        </button>
        <button className="btn primario" onClick={() => definirEdicao({})}>
          <Plus size={16} />
          Registrar troco
        </button>
      </div>
      {erro && !edicao && !entrega && (
        <p className="aviso erro" role="alert">
          {erro}
        </p>
      )}
      <div className="tabela-scroll">
        <table>
          <thead>
            <tr>
              {[
                'Valor informado',
                'Valor contabilizado',
                'Valor restante',
                'Responsável',
                'Data',
                'Ações',
              ].map((t) => (
                <th key={t}>{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lista.map((t) => (
              <tr key={t.id_trc}>
                <td>{reais(t.vlr_trc)}</td>
                <td>{reais(t.contabilizado)}</td>
                <td>
                  <strong>{reais(t.restante)}</strong>
                </td>
                <td>{t.autor.nom_usr}</td>
                <td>{data(t.dt_trc)}</td>
                <td>
                  <div className="acoes">
                    <button
                      className="btn compacto"
                      aria-label="Entregar troco ao entregador"
                      title="Entregar ao entregador"
                      disabled={Number(t.restante) <= 0}
                      onClick={() => definirEntrega(t)}
                    >
                      <HandCoins size={16} />
                    </button>
                    <button
                      className="btn compacto"
                      aria-label="Editar troco"
                      title="Editar"
                      onClick={() => definirEdicao(t)}
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      className="btn compacto"
                      aria-label="Ver entregas do troco"
                      title="Ver entregas"
                      onClick={() => definirVisto(t)}
                    >
                      <Eye size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!lista.length && <p className="aviso">Nenhum troco registrado no período.</p>}
      {edicao && (
        <Modal
          titulo={edicao.id_trc ? 'Editar troco' : 'Registrar troco'}
          fechar={() => definirEdicao(null)}
        >
          <Formulario
            erro={erro}
            ocupado={ocupado}
            rotulo="Salvar"
            enviar={(d) =>
              salvar(
                edicao.id_trc ? `/trocos/${edicao.id_trc}` : '/trocos',
                d,
                () => definirEdicao(null),
                edicao.id_trc ? 'PUT' : 'POST',
              )
            }
          >
            <Campo
              titulo="Valor do troco"
              nome="vlr_trc"
              tipo="number"
              passo="0.01"
              min="0.01"
              valor={edicao.vlr_trc ?? ''}
            />
            <Campo
              titulo="Observação"
              nome="obs_trc"
              obrigatorio={false}
              valor={edicao.obs_trc ?? ''}
            />
          </Formulario>
        </Modal>
      )}
      {entrega && (
        <Modal
          titulo="Entregar troco"
          subtitulo={`Restante: ${reais(entrega.restante)}`}
          fechar={() => definirEntrega(null)}
        >
          <Formulario
            erro={erro}
            ocupado={ocupado}
            impedido={!pendentes.length}
            rotulo="Entregar"
            enviar={(d) =>
              salvar(
                '/caixa-registro/movimentos',
                {
                  id_ab: d.id_ab,
                  id_trc: entrega.id_trc,
                  chave_idem: crypto.randomUUID(),
                  tp_mov: 'TROCO_ENTRADA',
                  valores: { dinheiro: d.dinheiro, cartao: '0' },
                },
                () => {
                  definirEntrega(null);
                  atualizarCaixa();
                },
              )
            }
          >
            {pendentes.length ? (
              <Selecao titulo="Entregador" nome="id_ab">
                {pendentes.map((a) => (
                  <option key={a.id_ab} value={a.id_ab}>
                    {a.entregador.usuario.nom_usr}
                  </option>
                ))}
              </Selecao>
            ) : (
              <p className="aviso">Nenhum entregador com caixa aberto nesta data.</p>
            )}
            <Campo titulo="Valor" nome="dinheiro" tipo="number" passo="0.01" min="0.01" />
          </Formulario>
        </Modal>
      )}
      {visto && (
        <Modal
          titulo="Entregas do troco"
          subtitulo={`${reais(visto.vlr_trc)} · ${visto.autor.nom_usr}`}
          fechar={() => definirVisto(null)}
        >
          {visto.obs_trc && <p>{visto.obs_trc}</p>}
          {visto.movimentos.length ? (
            <table>
              <thead>
                <tr>
                  <th>Entregador</th>
                  <th>Valor</th>
                  <th>Horário</th>
                </tr>
              </thead>
              <tbody>
                {visto.movimentos.map((m) => (
                  <tr key={m.id_mov}>
                    <td>{m.abertura.entregador.usuario.nom_usr}</td>
                    <td>{(m.tp_mov === 'TROCO_SAIDA' ? '− ' : '') + reais(m.valores.dinheiro)}</td>
                    <td>{data(m.dt_mov)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="aviso">Nenhum troco entregue ainda.</p>
          )}
        </Modal>
      )}
    </>
  );
}
