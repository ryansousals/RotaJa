import { useEffect, useState } from 'react';
import { api } from '../../servicos/cliente-api.js';
import { reais, data } from '../../utilitarios/formatacao.js';
import { status } from '../../dominio/status-pedido.js';
import { eOperador } from '../../dominio/permissoes.js';
import { Download, Printer, Search } from 'lucide-react';
import { hojeRel, intervaloRel } from '../../utilitarios/periodo-relatorio.js';
import { baixarCSV } from '../../utilitarios/exportar-csv.js';
import { pagamentos } from './pagamentos.js';
export function Relatorios({ usuario }) {
  const [tipo, definirTipo] = useState('chamadas'),
    [inicio, definirInicio] = useState(hojeRel().slice(0, 8) + '01'),
    [fim, definirFim] = useState(hojeRel());
  const [emp, definirEmp] = useState([]),
    [ent, definirEnt] = useState([]),
    [empresa, definirEmpresa] = useState(''),
    [entregador, definirEntregador] = useState(''),
    [st, definirSt] = useState(''),
    [rep, definirRep] = useState('TODOS'),
    [busca, definirBusca] = useState('');
  const [dados, definirDados] = useState(null),
    [erro, definirErro] = useState(''),
    [ocupado, definirOcupado] = useState(false);
  useEffect(() => {
    if (eOperador(usuario))
      Promise.all([api('/empresas'), api('/entregadores?caixa_aberto=true')])
        .then(([p, e]) => {
          definirEmp(p);
          definirEnt(e);
        })
        .catch((e) => definirErro(e.message));
  }, [usuario]);
  async function gerar() {
    definirOcupado(true);
    definirErro('');
    definirDados(null);
    try {
      const q = new URLSearchParams({
        ...intervaloRel(inicio, fim),
        tipo,
        repasse: tipo === 'chamadas' ? 'TODOS' : rep,
        ...(empresa
          ? {
              id_emp: empresa,
            }
          : {}),
        ...(entregador
          ? {
              id_ent: entregador,
            }
          : {}),
        ...(st && tipo === 'chamadas'
          ? {
              status: st,
            }
          : {}),
        busca,
      });
      definirDados(await api('/relatorios?' + q));
    } catch (e) {
      definirErro(e.message);
    } finally {
      definirOcupado(false);
    }
  }
  const valor = (v, t) =>
    v === null || v === undefined
      ? '—'
      : t === 'moeda'
        ? reais(String(v))
        : t === 'data'
          ? data(String(v))
          : (status[String(v)] ?? pagamentos[String(v)] ?? String(v));
  return (
    <div className="relatorios">
      <div className="pagina-titulo nao-imprimir">
        <div>
          <span className="sobretitulo">CONSULTA E CONFERÊNCIA</span>
          <h1>Relatórios</h1>
          <p>Confira chamadas e repasses com os valores registrados em cada entrega.</p>
        </div>
      </div>
      <form
        className="cartao filtros-relatorio nao-imprimir"
        onSubmit={(e) => {
          e.preventDefault();
          void gerar();
        }}
      >
        <label className="campo">
          <span>Relatório</span>
          <select
            value={tipo}
            onChange={(e) => {
              definirTipo(e.target.value);
              definirDados(null);
            }}
          >
            <option value="chamadas">Chamadas por período</option>
            {usuario.tp_usr !== 'REMETENTE' && (
              <option value="entregadores">Repasse dos entregadores</option>
            )}
            {usuario.tp_usr !== 'ENTREGADOR' && (
              <option value="empresas">Repasse das empresas</option>
            )}
          </select>
        </label>
        <label className="campo">
          <span>Data inicial</span>
          <input
            type="date"
            required
            value={inicio}
            max={fim}
            onChange={(e) => definirInicio(e.target.value)}
          />
        </label>
        <label className="campo">
          <span>Data final</span>
          <input
            type="date"
            required
            value={fim}
            min={inicio}
            onChange={(e) => definirFim(e.target.value)}
          />
        </label>
        {eOperador(usuario) && (
          <>
            <label className="campo">
              <span>Empresa</span>
              <select value={empresa} onChange={(e) => definirEmpresa(e.target.value)}>
                <option value="">Todas as empresas</option>
                {emp.map((e) => (
                  <option key={e.id_emp} value={e.id_emp}>
                    {e.nom_fan}
                  </option>
                ))}
              </select>
            </label>
            <label className="campo">
              <span>Entregador</span>
              <select value={entregador} onChange={(e) => definirEntregador(e.target.value)}>
                <option value="">Todos os entregadores</option>
                {ent.map((e) => (
                  <option key={e.id_ent} value={e.id_ent}>
                    {e.usuario.nom_usr}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
        {tipo === 'chamadas' ? (
          <label className="campo">
            <span>Status da chamada</span>
            <select value={st} onChange={(e) => definirSt(e.target.value)}>
              <option value="">Todos</option>
              {Object.entries(status).map(([v, t]) => (
                <option key={v} value={v}>
                  {t}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <label className="campo">
            <span>Status do repasse</span>
            <select value={rep} onChange={(e) => definirRep(e.target.value)}>
              <option value="TODOS">Todos</option>
              <option value="FAZER">Fazer Repasse (não quitados)</option>
              <option value="NAO_FAZER">Não Fazer Repasse (já quitados)</option>
            </select>
          </label>
        )}
        <label className="campo">
          <span>Buscar entregador por nome</span>
          <input
            value={busca}
            onChange={(e) => definirBusca(e.target.value)}
            placeholder="Nome do entregador"
          />
        </label>
        <button className="btn primario" disabled={ocupado}>
          <Search size={16} />
          {ocupado ? 'Gerando…' : 'Gerar relatório'}
        </button>
      </form>
      {erro && (
        <p className="aviso erro" role="alert">
          {erro}
        </p>
      )}
      {dados && (
        <>
          <div className="acoes nao-imprimir">
            <button className="btn" onClick={() => window.print()}>
              <Printer size={16} />
              Imprimir / Salvar PDF
            </button>
            <button
              className="btn"
              onClick={() =>
                baixarCSV('rotaja-' + dados.tipo, [
                  [dados.empresa, dados.inicio, dados.fim],
                  dados.colunas.map((c) => c.titulo),
                  ...dados.linhas.map((l) => dados.colunas.map((c) => valor(l[c.chave], c.tipo))),
                  [dados.nota],
                ])
              }
            >
              <Download size={16} />
              Exportar CSV
            </button>
          </div>
          {dados.tipo === 'entregadores' && (
            <div className="resumos-relatorio">
              <article className="cartao">
                <h2>Pedidos</h2>
                <p>Nº de pedidos: 0</p>
                <p>Comissão dos pedidos: R$ 0,00</p>
                <p>Taxas dos pedidos: R$ 0,00</p>
                <p>Acréscimos e devolvidos: —</p>
                <small>Pedidos de catálogo não são registrados nesta versão.</small>
              </article>
              <article className="cartao">
                <h2>Chamadas</h2>
                <p>Nº de chamadas: {dados.resumo.chamadas}</p>
                <p>Comissão: {reais(dados.resumo.comissao)}</p>
                <p>Taxas de entrega: {reais(dados.resumo.taxa)}</p>
                <p>Chamadas devolvidas: —</p>
              </article>
              <article className="cartao">
                <h2>Repasses</h2>
                <p>Vales: —</p>
                <p>Repasse chamadas: {reais(dados.resumo.ganho)}</p>
                <p>Repasse pedidos: R$ 0,00</p>
                <strong>Total: {reais(dados.resumo.ganho)}</strong>
              </article>
            </div>
          )}
          <section className="cartao folha-relatorio">
            <h2>RotaJá</h2>
            <h3>
              {dados.tipo === 'chamadas'
                ? 'RELATÓRIO DE CHAMADAS POR PERÍODO'
                : dados.tipo === 'empresas'
                  ? 'RELATÓRIO DE REPASSE DAS EMPRESAS'
                  : 'RELATÓRIO DE REPASSE DOS ENTREGADORES'}
            </h3>
            <p>
              {data(dados.inicio)} até {data(dados.fim)} (fim exclusivo · Fortaleza)
            </p>
            <strong>{dados.empresa}</strong>
            <div className="tabela-scroll">
              <table>
                <thead>
                  <tr>
                    {dados.colunas.map((c) => (
                      <th key={c.chave}>{c.titulo}</th>
                    ))}
                    {dados.tipo === 'entregadores' && <th className="nao-imprimir">Ações</th>}
                  </tr>
                </thead>
                <tbody>
                  {dados.linhas.map((l, i) => (
                    <tr key={i}>
                      {dados.colunas.map((c) => (
                        <td key={c.chave}>{valor(l[c.chave], c.tipo)}</td>
                      ))}
                      {dados.tipo === 'entregadores' && (
                        <td className="nao-imprimir">
                          <a href="#caixa" className="btn compacto">
                            Conferir caixa
                          </a>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!dados.linhas.length && (
              <p className="aviso">Nenhum registro no período e filtros selecionados.</p>
            )}
            <p className="nota-relatorio">{dados.nota}</p>
            <small>
              {dados.linhas.length} registros · Gerado em {data(new Date().toISOString())}
            </small>
          </section>
        </>
      )}
    </div>
  );
}
