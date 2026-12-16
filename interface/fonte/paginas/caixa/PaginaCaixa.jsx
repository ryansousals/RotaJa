import { EncerrarCaixaGeral } from './modais/EncerrarCaixaGeral.jsx';
import { DetalhesFechamento } from './modais/DetalhesFechamento.jsx';
import { DetalhamentoParciais } from './modais/DetalhamentoParciais.jsx';
import { DetalhesAbertura } from './modais/DetalhesAbertura.jsx';
import { EditarAbertura } from './formularios/FormularioEdicaoAbertura.jsx';
import { HistoricoAberturas } from './componentes/HistoricoAberturas.jsx';
import { BotaoCSV } from './componentes/BotaoCSV.jsx';
import { useEffect, useState } from 'react';
import { Pencil, ChartPie, Calculator, Eye, Plus } from 'lucide-react';
import { api } from '../../servicos/cliente-api.js';
import { data, reais } from '../../utilitarios/formatacao.js';
import { eOperador } from '../../dominio/permissoes.js';
import { hojeRel } from '../../utilitarios/periodo-relatorio.js';
import { Abrir } from './formularios/FormularioAbertura.jsx';
import { Fechar } from './formularios/FormularioFechamento.jsx';
import { HistoricoVales } from './componentes/HistoricoVales.jsx';
import { FechamentosConcluidos } from './componentes/FechamentosConcluidos.jsx';
import { TabelaCaixas } from './componentes/TabelaCaixas.jsx';
import { ResumoGeral } from './componentes/ResumoGeral.jsx';
import { RegistroTroco } from './componentes/RegistroTroco.jsx';
import { LancarVale } from './formularios/FormularioVale.jsx';
import { Lancar } from './formularios/FormularioMovimento.jsx';
import { inicial } from './configuracao-registro.js';
export function CaixaDiario({ usuario }) {
  const op = eOperador(usuario),
    [aba, definirAba] = useState('aberturas'),
    [dia, definirDia] = useState(hojeRel()),
    [idEnt, definirIdEnt] = useState(''),
    [ent, definirEnt] = useState([]),
    [dados, definirDados] = useState(inicial),
    [erro, definirErro] = useState(''),
    [rev, definirRev] = useState(0),
    [ocupado, definirOcupado] = useState(false),
    [carregando, definirCarregando] = useState(false);
  const [novo, definirNovo] = useState(false),
    [pre, definirPre] = useState(null),
    [parcial, definirParcial] = useState(null),
    [vale, definirVale] = useState(null),
    [visao, definirVisao] = useState(null),
    [detalhe, definirDetalhe] = useState(null),
    [edicao, definirEdicao] = useState(null),
    [abertura, definirAbertura] = useState(null),
    [geral, definirGeral] = useState(false);
  const atualizar = () => definirRev((x) => x + 1);
  useEffect(() => {
    if (op)
      api('/entregadores')
        .then(definirEnt)
        .catch((e) => definirErro(e.message));
  }, [op]);
  useEffect(() => {
    let ativo = true;
    if (!dia) return;
    definirCarregando(true);
    definirDados(inicial);
    api(
      '/caixa-registro?' +
        new URLSearchParams({
          dia,
          ...(idEnt
            ? {
                id_ent: idEnt,
              }
            : {}),
        }),
    )
      .then((d) => {
        if (ativo) {
          definirDados(d);
          definirErro('');
        }
      })
      .catch((e) => {
        if (ativo) definirErro(e.message);
      })
      .finally(() => {
        if (ativo) definirCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [dia, idEnt, rev]);
  async function fechar(a) {
    definirOcupado(true);
    try {
      definirPre(await api(`/caixa-diario/${a.id_ab}/previa`));
    } catch (e) {
      definirErro(e.message);
    } finally {
      definirOcupado(false);
    }
  }
  async function quitar(c) {
    definirOcupado(true);
    try {
      await api(`/caixas/${c.id_cx}/quitar`, {});
      atualizar();
    } catch (e) {
      definirErro(e.message);
    } finally {
      definirOcupado(false);
    }
  }
  const abas = [
    ['aberturas', 'Abertura de Caixa'],
    ['pendentes', 'Fech. Pendentes'],
    ['concluidos', 'Fech. Concluídos'],
    ...(op
      ? [
          ['geral', 'Fech. Geral'],
          ['geral-concluido', 'Fech. Geral Concluído'],
          ['troco', 'Registro de Troco'],
        ]
      : []),
    ['vales', 'Histórico de Vales'],
    ['historico', 'Histórico de Abertura'],
  ];
  // Estas abas têm período próprio e não usam a data do caixa.
  const comPeriodo = ['vales', 'historico'].includes(aba);
  const caixas = dados.caixas.filter((c) =>
    aba === 'concluidos' ? c.st_cx === 'QUITADO' : c.st_cx !== 'QUITADO',
  );
  return (
    <>
      <div className="pagina-titulo">
        <div>
          <h1>Registro de Caixa</h1>
        </div>
      </div>
      <section className="cartao registro-caixa">
        <div className="abas" role="tablist" aria-label="Fluxos do caixa">
          {abas.map(([v, n]) => (
            <button
              role="tab"
              aria-selected={aba === v}
              key={v}
              className={aba === v ? 'ativa' : ''}
              onClick={() => definirAba(v)}
            >
              {n}
            </button>
          ))}
        </div>
        <div className="periodo-bar">
          {aba === 'aberturas' && (
            <button className="btn primario" onClick={() => definirNovo(true)}>
              <Plus size={16} />
              Abrir caixa
            </button>
          )}
          {!comPeriodo && (
            <label>
              Data do caixa
              <input
                aria-label="Data do caixa"
                type="date"
                value={dia}
                onChange={(e) => definirDia(e.target.value)}
              />
            </label>
          )}
          {op && (
            <label>
              Entregador
              <select
                aria-label="Filtrar entregador"
                value={idEnt}
                onChange={(e) => definirIdEnt(e.target.value)}
              >
                <option value="">Todos os entregadores</option>
                {ent.map((e) => (
                  <option key={e.id_ent} value={e.id_ent}>
                    {e.usuario.nom_usr}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button className="btn" disabled={carregando} onClick={atualizar}>
            Atualizar
          </button>
          {aba === 'aberturas' && (
            <BotaoCSV
              nome={'aberturas-' + dia}
              cabecalho={['Entregador', 'Valor', 'Bag', 'Maquininha', 'Situação', 'Aberto em']}
              linhas={dados.aberturas.map((a) => [
                a.entregador.usuario.nom_usr,
                reais(a.vlr_ab),
                a.num_bag,
                a.num_maq,
                a.id_cx ? 'Fechado' : 'Aberto',
                data(a.dt_ab),
              ])}
            />
          )}
        </div>
        {erro && (
          <p className="aviso erro" role="alert">
            {erro}
          </p>
        )}
        {carregando && (
          <p role="status" className="aviso">
            Carregando caixa…
          </p>
        )}
        {aba === 'pendentes' && (
          <>
            <div className="tabela-scroll">
              <table>
                <thead>
                  <tr>
                    {[
                      'Entregador',
                      'Total no sistema',
                      'Disponível',
                      'Fechamento parcial',
                      'Vales',
                      'Fechamento',
                    ].map((t) => (
                      <th key={t}>{t}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {dados.pendentes.map((p) => (
                    <tr key={p.id_ab}>
                      <td>
                        <strong>{p.entregador.usuario.nom_usr}</strong>
                        <small className="celula-detalhe">Aberto em {data(p.dt_ab)}</small>
                      </td>
                      <td>
                        {reais(p.total_sistema)}
                        <small className="celula-detalhe">Troco + recebido dos clientes</small>
                      </td>
                      <td>
                        <span className={'badge ' + (p.disponivel ? 'verde' : 'vermelho')}>
                          {p.disponivel ? 'DISPONÍVEL' : 'INDISPONÍVEL'}
                        </span>
                        <small className="celula-detalhe">{p.motivo}</small>
                      </td>
                      <td>
                        <div className="acoes">
                          {op && (
                            <button
                              className="btn compacto"
                              aria-label={`Registrar parcial de ${p.entregador.usuario.nom_usr}`}
                              onClick={() => definirParcial(p)}
                            >
                              <Pencil size={16} />
                            </button>
                          )}
                          <button
                            className="btn compacto"
                            aria-label={`Detalhar parciais de ${p.entregador.usuario.nom_usr}`}
                            onClick={() => definirVisao(p)}
                          >
                            <ChartPie size={16} />
                          </button>
                          <span>{reais(p.total_parcial)}</span>
                        </div>
                      </td>
                      <td>
                        <div className="acoes">
                          {op && (
                            <button
                              className="btn compacto"
                              title="Lançar vale"
                              aria-label={`Lançar vale de ${p.entregador.usuario.nom_usr}`}
                              onClick={() => definirVale(p)}
                            >
                              <Plus size={16} />
                            </button>
                          )}
                          <span>{reais(p.total_vales)}</span>
                        </div>
                      </td>
                      <td>
                        <button
                          className="btn compacto"
                          aria-label={`Fechar caixa de ${p.entregador.usuario.nom_usr}`}
                          disabled={!p.disponivel || ocupado}
                          onClick={() => void fechar(p)}
                        >
                          <Calculator size={17} />
                          Fechar caixa
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!dados.pendentes.length && !carregando && (
              <p className="aviso">Nenhum caixa aberto pendente nesta data.</p>
            )}
            <h3 className="secao-cab">Aguardando validação do acerto</h3>
            <TabelaCaixas
              caixas={caixas}
              op={op}
              detalhe={definirDetalhe}
              quitar={(c) => void quitar(c)}
            />
          </>
        )}
        {aba === 'aberturas' && (
          <>
            <div className="tabela-scroll">
              <table>
                <thead>
                  <tr>
                    {['Entregador', 'Valor', 'Bag', 'Maquininha', 'Situação', 'Opções'].map((t) => (
                      <th key={t}>{t}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {dados.aberturas.map((a) => {
                    const p = dados.pendentes.find((p) => p.id_ab === a.id_ab);
                    return (
                      <tr key={a.id_ab}>
                        <td>
                          <strong>{a.entregador.usuario.nom_usr}</strong>
                          <small className="celula-detalhe">{data(a.dt_ab)}</small>
                        </td>
                        <td>{reais(a.vlr_ab)}</td>
                        <td>{a.num_bag || '—'}</td>
                        <td>{a.num_maq || '—'}</td>
                        <td>
                          <span className={'badge ' + (a.id_cx ? '' : 'verde')}>
                            {a.id_cx ? 'Fechado' : 'Aberto'}
                          </span>
                        </td>
                        <td>
                          <div className="acoes">
                            {op && p && (
                              <button
                                className="btn compacto"
                                title="Editar abertura"
                                aria-label={`Editar abertura de ${a.entregador.usuario.nom_usr}`}
                                onClick={() => definirEdicao(a)}
                              >
                                <Pencil size={16} />
                              </button>
                            )}
                            <button
                              className="btn compacto"
                              title="Ver abertura"
                              aria-label={`Ver abertura de ${a.entregador.usuario.nom_usr}`}
                              onClick={() => definirAbertura(a)}
                            >
                              <Eye size={16} />
                            </button>
                            {p ? (
                              <button
                                className="btn compacto"
                                aria-label={`Fechar caixa de ${a.entregador.usuario.nom_usr}`}
                                disabled={!p.disponivel || ocupado}
                                title={p.disponivel ? undefined : p.motivo}
                                onClick={() => void fechar(p)}
                              >
                                <Calculator size={16} />
                                Fechar
                              </button>
                            ) : (
                              a.caixa && (
                                <button
                                  className="btn compacto"
                                  onClick={() =>
                                    definirDetalhe({ ...a.caixa, entregador: a.entregador })
                                  }
                                >
                                  Detalhes
                                </button>
                              )
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {!dados.aberturas.length && !carregando && (
              <p className="aviso">Nenhum caixa aberto nesta data.</p>
            )}
          </>
        )}
        {aba === 'concluidos' && !carregando && (
          <FechamentosConcluidos caixas={caixas} detalhe={definirDetalhe} />
        )}
        {aba === 'vales' && (
          <HistoricoVales idEnt={idEnt} op={op} entregadores={ent} revisao={rev} />
        )}
        {aba === 'historico' && (
          <HistoricoAberturas idEnt={idEnt} revisao={rev} ver={definirAbertura} />
        )}
        {aba === 'troco' && (
          <RegistroTroco pendentes={dados.pendentes} atualizarCaixa={atualizar} />
        )}
        {aba === 'geral' && dados.geral && (
          <>
            <ResumoGeral g={dados.geral} />
            <div className="secao-cab">
              <p>
                O encerramento consolida todos os entregadores do dia, independentemente do filtro.
                Disponível após o término do dia e a quitação de todos os caixas.
              </p>
              <button
                className="btn primario"
                disabled={!!dados.encerrados.length || dia >= hojeRel()}
                onClick={() => definirGeral(true)}
              >
                {dados.encerrados.length ? 'Dia encerrado' : 'Encerrar caixa geral'}
              </button>
            </div>
          </>
        )}
        {aba === 'geral-concluido' &&
          (dados.encerrados.length ? (
            dados.encerrados.map((g) => (
              <article key={g.id_ger}>
                <div className="secao-cab">
                  <h2>Dia {g.resumo.dia} · Encerrado</h2>
                  <p>
                    {g.autor.nom_usr} · {data(g.dt_fec)}
                  </p>
                </div>
                <ResumoGeral g={g.resumo} />
                <p className="aviso">{g.obs_ger}</p>
                <p className="nota-relatorio">
                  Fechamento global arquivado: inclui todos os entregadores, sem recálculo
                  retroativo.
                </p>
              </article>
            ))
          ) : (
            <p className="aviso">Nenhum fechamento geral concluído nesta data.</p>
          ))}
      </section>
      <p className="nota-relatorio">
        Horário de Fortaleza. O caixa confere apenas dinheiro e cartão (maquininha); vales entram no
        valor informado do fechamento.
      </p>
      {novo && (
        <Abrir
          usuario={usuario}
          fechar={() => definirNovo(false)}
          pronto={() => {
            definirNovo(false);
            atualizar();
          }}
        />
      )}
      {edicao && (
        <EditarAbertura
          abertura={edicao}
          sair={() => definirEdicao(null)}
          pronto={() => {
            definirEdicao(null);
            atualizar();
          }}
        />
      )}
      {abertura && <DetalhesAbertura abertura={abertura} sair={() => definirAbertura(null)} />}
      {pre && (
        <Fechar
          previa={pre}
          op={op}
          sair={() => {
            definirPre(null);
            atualizar();
          }}
          pronto={() => {
            definirPre(null);
            atualizar();
          }}
        />
      )}
      {parcial && (
        <Lancar
          aberturas={[parcial]}
          sair={() => definirParcial(null)}
          pronto={() => {
            definirParcial(null);
            atualizar();
          }}
        />
      )}
      {vale && (
        <LancarVale
          abertura={vale}
          sair={() => definirVale(null)}
          pronto={() => {
            definirVale(null);
            atualizar();
          }}
        />
      )}
      {visao && <DetalhamentoParciais visao={visao} definirVisao={definirVisao} dados={dados} />}
      {detalhe && <DetalhesFechamento detalhe={detalhe} definirDetalhe={definirDetalhe} />}
      {geral && (
        <EncerrarCaixaGeral
          dia={dia}
          definirGeral={definirGeral}
          erro={erro}
          ocupado={ocupado}
          definirOcupado={definirOcupado}
          definirAba={definirAba}
          atualizar={atualizar}
          definirErro={definirErro}
        />
      )}
    </>
  );
}
