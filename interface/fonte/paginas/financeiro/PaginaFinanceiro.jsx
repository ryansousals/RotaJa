import { ConfirmarPrestacao } from './modais/ConfirmarPrestacao.jsx';
import { useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  BadgeCheck,
  Banknote,
  CalendarDays,
  Check,
  Download,
  Plus,
  Wallet,
} from 'lucide-react';
import { api } from '../../servicos/cliente-api.js';
import { data, reais } from '../../utilitarios/formatacao.js';
import { eOperador } from '../../dominio/permissoes.js';
import { Indicador } from '../../componentes/Indicador.jsx';
import { Vazio } from '../../componentes/Vazio.jsx';
import { GerarFechamento } from './formularios/GerarFechamento.jsx';
import { hoje, limites } from './periodo.js';
export function Financeiro({ usuario, avisar, atualizar, revisao }) {
  const [inicio, definirInicio] = useState(hoje().slice(0, 8) + '01'),
    [fim, definirFim] = useState(hoje()),
    [dados, definirDados] = useState(null);
  const [erro, definirErro] = useState(''),
    [aba, definirAba] = useState(usuario.tp_usr === 'REMETENTE' ? 'repasses' : 'caixas');
  const [novo, definirNovo] = useState(false),
    [quitar, definirQuitar] = useState(null),
    [ocupado, definirOcupado] = useState(false);
  const op = eOperador(usuario);
  useEffect(() => {
    let ativo = true;
    if (!inicio || !fim) return;
    const intervalo = limites(inicio, fim);
    api('/financeiro?' + new URLSearchParams(intervalo))
      .then((d) => {
        if (ativo) {
          definirDados(d);
          definirErro('');
        }
      })
      .catch((e) => {
        if (ativo) {
          definirErro(e.message);
          definirDados(null);
        }
      });
    return () => {
      ativo = false;
    };
  }, [inicio, fim, revisao]);
  function exportar() {
    if (!dados) return;
    const linhas =
      aba === 'caixas'
        ? [
            [
              'Entregador',
              'Inicio',
              'Fim',
              'Corridas',
              'Ganhos',
              'Dinheiro',
              'Saldo ADM',
              'Status',
            ],
            ...dados.caixas.map((c) => [
              c.entregador.usuario.nom_usr,
              data(c.dt_ini),
              data(c.dt_fim),
              c.qtd_peds,
              c.vlr_tot_ganho,
              c.vlr_tot_rec_din,
              c.vlr_saldo_rep_adm,
              c.st_cx,
            ]),
          ]
        : [
            ['Empresa', 'Inicio', 'Fim', 'Valor', 'Status'],
            ...dados.repasses.map((r) => [
              r.empresa.nom_fan,
              data(r.dt_ini),
              data(r.dt_fim),
              r.vlr_rep,
              r.st_rep,
            ]),
          ];
    // Neutraliza fórmulas de planilha em campos controlados por usuários.
    const csv =
      '\uFEFF' +
      linhas
        .map((l) =>
          l
            .map(
              (v) =>
                '"' +
                String(v)
                  .replace(/^[=+@\-]/, "'$&")
                  .replaceAll('"', '""') +
                '"',
            )
            .join(';'),
        )
        .join('\r\n');
    const url = URL.createObjectURL(
      new Blob([csv], {
        type: 'text/csv;charset=utf-8',
      }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = `rotaja-${aba}-${inicio}-${fim}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <>
      <div className="pagina-titulo">
        <div>
          <span className="sobretitulo">CONTROLE E PRESTAÇÃO DE CONTAS</span>
          <h1>{usuario.tp_usr === 'ENTREGADOR' ? 'Meu caixa' : 'Financeiro'}</h1>
          <p>Ganhos, cobranças e acertos com transparência.</p>
        </div>
        <div className="acoes">
          <button className="btn" disabled={!dados} onClick={exportar}>
            <Download size={16} />
            Exportar CSV
          </button>
          {(op || usuario.tp_usr === 'ENTREGADOR') && (
            <button className="btn primario" onClick={() => definirNovo(true)}>
              <Plus size={16} />
              {aba === 'caixas' ? 'Fechar caixa' : 'Gerar repasse'}
            </button>
          )}
        </div>
      </div>
      <div className="periodo-bar">
        <CalendarDays size={18} />
        <strong>Período de consulta</strong>
        <label>
          De
          <input
            type="date"
            aria-label="Início da consulta"
            value={inicio}
            onChange={(e) => definirInicio(e.target.value)}
            max={fim}
          />
        </label>
        <label>
          Até
          <input
            type="date"
            aria-label="Fim da consulta"
            value={fim}
            onChange={(e) => definirFim(e.target.value)}
            min={inicio}
            max={hoje()}
          />
        </label>
        <span>Horário de Fortaleza (UTC−3)</span>
      </div>
      {erro && (
        <p className="aviso erro" role="alert">
          {erro}
        </p>
      )}
      {usuario.tp_usr !== 'REMETENTE' && (
        <>
          <div className="metricas">
            {[
              [BadgeCheck, dados?.resumo.qtd_peds ?? 0, 'Corridas concluídas', 'azul'],
              [Wallet, reais(dados?.resumo.vlr_tot_ganho), 'Ganhos de frete', 'verde'],
              [Banknote, reais(dados?.resumo.vlr_tot_rec_din), 'Dinheiro recebido', 'violeta'],
              [ArrowDownLeft, reais(dados?.resumo.vlr_saldo_rep_adm), 'Saldo para o ADM', 'ambar'],
            ].map(([Icone, v, t, c]) => {
              const I = Icone;
              return (
                <article className="cartao metrica" key={String(t)}>
                  <div>
                    <span>{String(t)}</span>
                    <span className={`metrica-icone ${c}`}>
                      <I size={19} />
                    </span>
                  </div>
                  <strong className="valor-financeiro">{String(v)}</strong>
                  <small>No período selecionado</small>
                </article>
              );
            })}
          </div>
          <div className="formula-caixa">
            <Wallet size={20} />
            <p>
              <strong>Dinheiro recebido − ganhos de frete = saldo para o ADM.</strong>
              <br />
              Um saldo negativo indica valor a receber pelo entregador. Pagamentos diretos à loja
              não entram no dinheiro em custódia.
            </p>
          </div>
        </>
      )}
      <section className="cartao">
        <div className="secao-cab">
          <h2>Fechamentos e acertos</h2>
        </div>
        <div className="abas financeiro-abas">
          {usuario.tp_usr !== 'REMETENTE' && (
            <button
              className={aba === 'caixas' ? 'ativa' : ''}
              onClick={() => definirAba('caixas')}
            >
              Caixas de entregadores
            </button>
          )}
          {usuario.tp_usr !== 'ENTREGADOR' && (
            <button
              className={aba === 'repasses' ? 'ativa' : ''}
              onClick={() => definirAba('repasses')}
            >
              Repasses às lojas
            </button>
          )}
        </div>
        <div className="tabela-scroll">
          <table>
            <thead>
              <tr>
                {(aba === 'caixas'
                  ? [
                      'Entregador',
                      'Período',
                      'Corridas',
                      'Ganhos',
                      'Dinheiro',
                      'Saldo ADM',
                      'Situação',
                      '',
                    ]
                  : ['Empresa', 'Período', 'Valor do acerto', 'Situação', '']
                ).map((t, i) => (
                  <th key={i}>{t}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {aba === 'caixas'
                ? dados?.caixas.map((c) => (
                    <tr key={c.id_cx}>
                      <td>
                        <strong>{c.entregador.usuario.nom_usr}</strong>
                      </td>
                      <td className="data-celula">
                        {data(c.dt_ini)}
                        <small className="celula-detalhe">até {data(c.dt_fim)}</small>
                      </td>
                      <td>{c.qtd_peds}</td>
                      <td>{reais(c.vlr_tot_ganho)}</td>
                      <td>{reais(c.vlr_tot_rec_din)}</td>
                      <td>
                        <strong>{reais(c.vlr_saldo_rep_adm)}</strong>
                      </td>
                      <td>
                        <Indicador valor={c.st_cx} />
                        {c.ref_comprovante && (
                          <small className="celula-detalhe">{c.ref_comprovante}</small>
                        )}
                      </td>
                      <td>
                        {op && c.st_cx === 'AGUARDANDO_VALIDACAO' && (
                          <button
                            className="btn compacto"
                            onClick={() =>
                              definirQuitar({
                                rota: `/caixas/${c.id_cx}/quitar`,
                                nome: c.entregador.usuario.nom_usr,
                              })
                            }
                          >
                            <Check size={14} />
                            Conferir
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                : dados?.repasses.map((r) => (
                    <tr key={r.id_rep}>
                      <td>
                        <strong>{r.empresa.nom_fan}</strong>
                      </td>
                      <td className="data-celula">
                        {data(r.dt_ini)}
                        <small className="celula-detalhe">até {data(r.dt_fim)}</small>
                      </td>
                      <td>
                        <strong>{reais(r.vlr_rep)}</strong>
                        <small className="celula-detalhe">
                          {Number(r.vlr_rep) < 0 ? 'Loja deve à central' : 'Central repassa à loja'}
                        </small>
                      </td>
                      <td>
                        <Indicador valor={r.st_rep} />
                        {r.ref_comprovante && (
                          <small className="celula-detalhe">{r.ref_comprovante}</small>
                        )}
                      </td>
                      <td>
                        {op && r.st_rep === 'PENDENTE' && (
                          <button
                            className="btn compacto"
                            onClick={() =>
                              definirQuitar({
                                rota: `/repasses/${r.id_rep}/quitar`,
                                nome: r.empresa.nom_fan,
                              })
                            }
                          >
                            <Check size={14} />
                            Conferir
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
        {dados && !(aba === 'caixas' ? dados.caixas : dados.repasses).length && (
          <Vazio
            titulo="Nenhum fechamento neste período"
            texto="Os fechamentos gerados aparecerão aqui para conferência."
          />
        )}
        <div className="tabela-rodape">
          <span>Períodos exibidos por sobreposição · até 100 fechamentos por consulta</span>
        </div>
      </section>
      {novo && (
        <GerarFechamento
          tipo={aba}
          usuario={usuario}
          fechar={() => definirNovo(false)}
          pronto={() => {
            definirNovo(false);
            atualizar();
            avisar('Fechamento gerado. Confira os valores antes de quitar.');
          }}
        />
      )}
      {quitar && (
        <ConfirmarPrestacao
          quitar={quitar}
          definirQuitar={definirQuitar}
          erro={erro}
          ocupado={ocupado}
          definirOcupado={definirOcupado}
          definirErro={definirErro}
          atualizar={atualizar}
          avisar={avisar}
        />
      )}
    </>
  );
}
