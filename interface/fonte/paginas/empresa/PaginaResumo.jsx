import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Banknote,
  Building2,
  CalendarDays,
  Download,
  Package,
  Plus,
  Wallet,
} from 'lucide-react';
import { api } from '../../servicos/cliente-api.js';
import { data, reais } from '../../utilitarios/formatacao.js';
import { status } from '../../dominio/status-pedido.js';
import { Indicador } from '../../componentes/Indicador.jsx';
import { Vazio } from '../../componentes/Vazio.jsx';
import { hoje } from './data-atual.js';
export function PortalEmpresa({ usuario, revisao }) {
  const [inicio, definirInicio] = useState(hoje().slice(0, 8) + '01'),
    [fim, definirFim] = useState(hoje());
  const [resumo, definirResumo] = useState(null),
    [erro, definirErro] = useState('');
  useEffect(() => {
    let ativo = true;
    definirResumo(null);
    definirErro('');
    if (!inicio || !fim || inicio > fim) {
      definirErro('Selecione um período válido.');
      return;
    }
    const ultimo = new Date(fim + 'T00:00:00-03:00');
    ultimo.setUTCDate(ultimo.getUTCDate() + 1);
    const query = new URLSearchParams({
      inicio: new Date(inicio + 'T00:00:00-03:00').toISOString(),
      fim: ultimo.toISOString(),
    });
    api('/portal/resumo?' + query)
      .then((r) => {
        if (ativo) definirResumo(r);
      })
      .catch((e) => {
        if (ativo) definirErro(e.message);
      });
    return () => {
      ativo = false;
    };
  }, [inicio, fim, revisao]);
  function exportar() {
    if (!resumo) return;
    const valores = [
      ['Indicador', 'Valor'],
      ['Início', inicio],
      ['Fim', fim],
      ['Chamadas no período', resumo.chamadas_periodo],
      ['Entregas concluídas no período', resumo.concluidas_periodo],
      ['Taxas de entregas concluídas', resumo.taxas_periodo],
      ['Dinheiro recolhido', resumo.dinheiro_periodo],
      ['PIX e cartão recebidos direto na loja', resumo.direto_loja_periodo],
      ['Repasses recebidos no período', resumo.recebido_periodo],
      ['Saldo atual de todo o histórico', resumo.saldo_atual],
      ['Ainda sem fechamento', resumo.sem_fechamento],
      ['Fechamentos pendentes', resumo.em_fechamento],
    ];
    const csv =
      '\uFEFF' +
      valores
        .map((l) => l.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(';'))
        .join('\r\n');
    const url = URL.createObjectURL(
      new Blob([csv], {
        type: 'text/csv;charset=utf-8',
      }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = `rotaja-resumo-empresa-${inicio}-${fim}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <>
      <div className="pagina-titulo">
        <div>
          <span className="sobretitulo">PORTAL DA EMPRESA</span>
          <h1>Resumo da minha loja</h1>
          <p>{usuario.empresa?.nom_fan} · Suas entregas e seus acertos em um só lugar.</p>
        </div>
        <div className="acoes">
          <button className="btn" disabled={!resumo} onClick={exportar}>
            <Download size={16} />
            Baixar resumo
          </button>
          <a className="btn primario" href="#nova-chamada">
            <Plus size={16} />
            Nova chamada
          </a>
        </div>
      </div>
      <section className="portal-saldo cartao">
        <div>
          <span className="sobretitulo">SALDO ATUAL · TODO O HISTÓRICO</span>
          <h2>A receber da administração</h2>
          <strong className="portal-valor" data-testid="a-receber">
            {resumo ? reais(resumo.a_receber) : '—'}
          </strong>
          <p>
            Dinheiro recolhido nas entregas concluídas, descontadas as taxas e os acertos já
            quitados.
          </p>
        </div>
        <div className="portal-saldo-detalhes">
          <span>
            Saldo ainda sem fechamento <b>{resumo ? reais(resumo.sem_fechamento) : '—'}</b>
          </span>
          <span>
            Saldo em fechamentos pendentes <b>{resumo ? reais(resumo.em_fechamento) : '—'}</b>
          </span>
          <span>
            Valor líquido a pagar à central <b>{resumo ? reais(resumo.a_pagar) : '—'}</b>
          </span>
          <a href="#financeiro">
            Consultar repasses e comprovantes <ArrowUpRight size={15} />
          </a>
        </div>
      </section>
      <div className="periodo-bar">
        <CalendarDays size={18} />
        <strong>Resultados do período</strong>
        <label>
          De
          <input
            aria-label="Início dos resultados"
            type="date"
            value={inicio}
            max={fim}
            onChange={(e) => definirInicio(e.target.value)}
          />
        </label>
        <label>
          Até
          <input
            aria-label="Fim dos resultados"
            type="date"
            value={fim}
            min={inicio}
            max={hoje()}
            onChange={(e) => definirFim(e.target.value)}
          />
        </label>
        <span>Horário de Fortaleza (UTC−3)</span>
      </div>
      {erro && (
        <p className="aviso erro" role="alert">
          {erro}
        </p>
      )}
      <div className="metricas">
        {[
          [
            Package,
            resumo?.chamadas_periodo,
            'Chamadas realizadas',
            'Por data de abertura',
            'azul',
          ],
          [
            Wallet,
            resumo ? reais(resumo.taxas_periodo) : undefined,
            'Gasto com taxas',
            'Somente entregas concluídas no período',
            'ambar',
          ],
          [
            Banknote,
            resumo ? reais(resumo.recebido_periodo) : undefined,
            'Repasses recebidos',
            'Por data de quitação',
            'verde',
          ],
          [
            Building2,
            resumo?.total_chamadas,
            'Total de chamadas',
            'Todo o histórico da loja',
            'violeta',
          ],
        ].map(([Icone, valor, titulo, nota, cor]) => {
          const I = Icone;
          return (
            <article className="cartao metrica" key={String(titulo)}>
              <div>
                <span>{String(titulo)}</span>
                <span className={`metrica-icone ${cor}`}>
                  <I size={19} />
                </span>
              </div>
              <strong>{valor === undefined ? '—' : String(valor)}</strong>
              <small>{String(nota)}</small>
            </article>
          );
        })}
      </div>
      <div className="portal-colunas">
        <section className="cartao">
          <div className="secao-cab">
            <h2>Suas chamadas no período</h2>
            <a className="btn" href="#entregas">
              Ver histórico
            </a>
          </div>
          <div className="portal-estados">
            {resumo &&
              Object.entries(resumo.estados).map(([s, n]) => (
                <div key={s}>
                  <Indicador valor={s} />
                  <b>{n}</b>
                  <progress
                    aria-label={status[s]}
                    max={Math.max(resumo.chamadas_periodo, 1)}
                    value={n}
                  />
                </div>
              ))}
            {resumo && !resumo.chamadas_periodo && (
              <Vazio
                titulo="Seu próximo destino começa aqui"
                texto="Abra uma chamada para solicitar sua primeira entrega neste período."
              />
            )}
          </div>
        </section>
        <section className="cartao portal-conferencia">
          <h2>Conferência de valores</h2>
          <p>Somente entregas concluídas no período selecionado.</p>
          <dl>
            <dt>Entregas concluídas</dt>
            <dd>{resumo?.concluidas_periodo ?? '—'}</dd>
            <dt>Dinheiro recolhido pelo entregador</dt>
            <dd>{resumo ? reais(resumo.dinheiro_periodo) : '—'}</dd>
            <dt>PIX e cartão direto para a loja</dt>
            <dd>{resumo ? reais(resumo.direto_loja_periodo) : '—'}</dd>
            <dt>Chamadas ativas agora (todos os dias)</dt>
            <dd>{resumo?.chamadas_ativas ?? '—'}</dd>
          </dl>
          <small>
            PIX e cartão pagos diretamente à loja não são valores a receber da administração.
            Entregas pagas na loja também geram a taxa de entrega.
          </small>
        </section>
      </div>
      <section className="cartao">
        <div className="secao-cab">
          <h2>Últimas chamadas do período</h2>
          <a href="#entregas" className="btn">
            Acompanhar entregas <ArrowUpRight size={15} />
          </a>
        </div>
        <div className="tabela-scroll">
          <table>
            <thead>
              <tr>
                {['Pedido', 'Destinatário', 'Bairro', 'Situação', 'Taxa', 'Abertura'].map((t) => (
                  <th key={t}>{t}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {resumo?.recentes.map((p) => (
                <tr key={p.id_ped}>
                  <td>#{p.num_ped}</td>
                  <td>{p.nom_dest}</td>
                  <td>{p.bairro.nom_bai}</td>
                  <td>
                    <Indicador valor={p.st_ped} />
                  </td>
                  <td>{reais(p.vlr_tx)}</td>
                  <td>{data(p.dt_cad)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {resumo && !resumo.recentes.length && (
          <Vazio texto="Nenhuma chamada aberta no período selecionado." />
        )}
      </section>
    </>
  );
}
