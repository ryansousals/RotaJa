import { ConfirmarExclusao } from './modais/ConfirmarExclusao.jsx';
import { useEffect, useState } from 'react';
import { Pencil, Plus, Search, ToggleLeft, ToggleRight, Trash2 } from 'lucide-react';
import { api } from '../../servicos/cliente-api.js';
import { porcentagem, reais } from '../../utilitarios/formatacao.js';
import { Vazio } from '../../componentes/Vazio.jsx';
import { CadastroForm } from './formularios/FormularioCadastro.jsx';
import { TarifasEmpresa } from './formularios/TarifasEmpresa.jsx';
import { config, perfil } from './configuracao.js';
export function Cadastros({ pagina, usuario, avisar, atualizar, revisao }) {
  const [itens, definirItens] = useState([]),
    [busca, definirBusca] = useState(''),
    [erro, definirErro] = useState(''),
    [carregando, definirCarregando] = useState(true);
  const [form, definirForm] = useState(null),
    [ocupado, definirOcupado] = useState(false);
  const [excluir, definirExcluir] = useState(null);
  const [tarifas, definirTarifas] = useState(null);
  const c = config[pagina];
  useEffect(() => {
    definirBusca('');
    definirForm(null);
  }, [pagina]);
  useEffect(() => {
    let ativo = true;
    definirCarregando(true);
    api('/' + pagina)
      .then((v) => {
        if (ativo) {
          definirItens(v);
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
  }, [pagina, revisao]);
  const filtrados = itens.filter((r) =>
    JSON.stringify(r).toLowerCase().includes(busca.toLowerCase()),
  );
  async function alternar(r) {
    definirOcupado(true);
    try {
      const id =
        'id_emp' in r ? r.id_emp : 'id_ent' in r ? r.id_ent : 'id_bai' in r ? r.id_bai : r.id_usr;
      await api(
        `/${pagina}/${id}`,
        {
          st_atv: !r.st_atv,
        },
        'PATCH',
      );
      atualizar();
      avisar(r.st_atv ? 'Cadastro desativado.' : 'Cadastro ativado.');
    } catch (e) {
      avisar(e.message, true);
    } finally {
      definirOcupado(false);
    }
  }
  return (
    <>
      <div className="pagina-titulo">
        <div>
          <h1>{c.titulo}</h1>
        </div>
        {(pagina !== 'bairros' || usuario.tp_usr === 'ADMINISTRADOR') && (
          <button className="btn primario" onClick={() => definirForm({})}>
            <Plus size={17} />
            Cadastrar {c.singular}
          </button>
        )}
      </div>
      <div className="cadastro-resumo">
        <div>
          <strong>
            {itens.length} {c.titulo.toLowerCase()}
          </strong>
          <small>{itens.filter((r) => r.st_atv).length} ativos na sua central</small>
        </div>
      </div>
      <section className="cartao">
        <div className="secao-cab">
          <h2>
            Todos os registros <span className="contador">{filtrados.length}</span>
          </h2>
          <label className="pesquisa">
            <Search size={16} />
            <input
              value={busca}
              onChange={(e) => definirBusca(e.target.value)}
              placeholder={`Buscar ${c.singular}`}
              aria-label={`Buscar ${c.singular}`}
            />
          </label>
        </div>
        {erro && (
          <p className="aviso erro" role="alert">
            {erro}
          </p>
        )}
        <div className="tabela-scroll">
          <table>
            <thead>
              <tr>
                {(pagina === 'empresas'
                  ? [
                      'Empresa',
                      'CPF / CNPJ',
                      'Endereço',
                      'Contato',
                      'Comissão',
                      'Situação',
                      'Ações',
                    ]
                  : pagina === 'entregadores'
                    ? ['Entregador', 'Placa', 'Telefone', 'Comissão', 'Situação', 'Ações']
                    : pagina === 'bairros'
                      ? [
                          'Bairro',
                          'Cidade',
                          'Frete',
                          'Ganho motoboy',
                          'Com retorno / ganho',
                          'Situação',
                          'Ações',
                        ]
                      : ['Usuário', 'E-mail', 'Perfil', 'Situação', 'Ações']
                ).map((t) => (
                  <th key={t}>{t}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtrados.map((r) => {
                const id =
                  'id_emp' in r
                    ? r.id_emp
                    : 'id_ent' in r
                      ? r.id_ent
                      : 'id_bai' in r
                        ? r.id_bai
                        : r.id_usr;
                const protegido =
                  (pagina === 'bairros' && usuario.tp_usr !== 'ADMINISTRADOR') ||
                  (pagina === 'usuarios' &&
                    (r.tp_usr === 'ADMINISTRADOR' ||
                      r.id_usr === usuario.id_usr ||
                      (r.tp_usr === 'OPERADOR' && usuario.tp_usr !== 'ADMINISTRADOR')));
                return (
                  <tr key={id}>
                    {pagina === 'empresas' ? (
                      <>
                        <td>
                          <strong>{r.nom_fan}</strong>
                          <small className="celula-detalhe">{r.raz_soc}</small>
                        </td>
                        <td>{r.doc_emp}</td>
                        <td>
                          {r.log_emp}, {r.num_emp}
                          <small className="celula-detalhe">
                            {r.bai_emp} · {r.cid_emp}
                          </small>
                        </td>
                        <td>{r.tel_emp}</td>
                        <td>{porcentagem(r.pct_com)}</td>
                      </>
                    ) : pagina === 'entregadores' ? (
                      <>
                        <td>
                          <strong>{r.usuario.nom_usr}</strong>
                          <small className="celula-detalhe">{r.usuario.eml_usr}</small>
                        </td>
                        <td>
                          <span className="placa">{r.pla_moto}</span>
                        </td>
                        <td>{r.tel_ent}</td>
                        <td>
                          {r.pct_com === null ? 'Ganho do bairro' : `${porcentagem(r.pct_com)}`}
                        </td>
                      </>
                    ) : pagina === 'bairros' ? (
                      <>
                        <td>
                          <strong>{r.nom_bai}</strong>
                        </td>
                        <td>
                          {r.cid_bai} / {r.uf_bai}
                        </td>
                        <td>{r.st_sob_consulta ? 'Sob consulta' : reais(r.vlr_tx_ent)}</td>
                        <td>{reais(r.vlr_ganho_ent)}</td>
                        <td>
                          {r.st_sob_consulta ? 'Sob consulta' : reais(Number(r.vlr_tx_ent) * 2)} /{' '}
                          {reais(Number(r.vlr_ganho_ent) * 2)}
                        </td>
                      </>
                    ) : (
                      <>
                        <td>
                          <strong>{r.nom_usr}</strong>
                        </td>
                        <td>{r.eml_usr}</td>
                        <td>{perfil[r.tp_usr]}</td>
                      </>
                    )}
                    <td>
                      <span className={`badge ${r.st_atv ? 'verde' : 'neutro'}`}>
                        <i />
                        {r.st_atv ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td>
                      <div className="acoes">
                        {['empresas', 'entregadores', 'bairros'].includes(pagina) &&
                          usuario.tp_usr === 'ADMINISTRADOR' && (
                            <button
                              className="icone"
                              aria-label={`Excluir ${c.singular} ${'id_emp' in r ? r.nom_fan : 'id_bai' in r ? r.nom_bai : r.usuario.nom_usr}`}
                              title={`Excluir ${c.singular}`}
                              onClick={() => {
                                definirErro('');
                                definirExcluir(r);
                              }}
                            >
                              <Trash2 size={17} />
                            </button>
                          )}
                        {pagina === 'empresas' && usuario.tp_usr === 'ADMINISTRADOR' && (
                          <button className="btn" onClick={() => definirTarifas(r)}>
                            Taxas por bairro
                          </button>
                        )}
                        {pagina !== 'usuarios' && !protegido && (
                          <button
                            className="icone"
                            title="Editar cadastro"
                            aria-label={`Editar ${c.singular}`}
                            onClick={() =>
                              definirForm({
                                registro: r,
                              })
                            }
                          >
                            <Pencil size={16} />
                          </button>
                        )}
                        <button
                          className="icone"
                          title={r.st_atv ? 'Desativar cadastro' : 'Ativar cadastro'}
                          aria-label={r.st_atv ? `Desativar ${c.singular}` : `Ativar ${c.singular}`}
                          disabled={protegido || ocupado}
                          onClick={() => alternar(r)}
                        >
                          {r.st_atv ? <ToggleRight size={22} /> : <ToggleLeft size={22} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!filtrados.length && !carregando && (
          <Vazio
            titulo={`Nenhum ${c.singular} encontrado`}
            texto="Cadastre sua rede para começar a operar."
          />
        )}
        {carregando && !itens.length && <p className="carregando">Carregando cadastros…</p>}
        <div className="tabela-rodape">
          <span>{filtrados.length} registros nesta lista</span>
        </div>
      </section>
      {excluir && (
        <ConfirmarExclusao
          c={c}
          excluir={excluir}
          definirExcluir={definirExcluir}
          erro={erro}
          ocupado={ocupado}
          definirOcupado={definirOcupado}
          definirErro={definirErro}
          atualizar={atualizar}
          avisar={avisar}
        />
      )}
      {tarifas && <TarifasEmpresa empresa={tarifas} fechar={() => definirTarifas(null)} />}
      {form && (
        <CadastroForm
          pagina={pagina}
          registro={form.registro}
          usuario={usuario}
          fechar={() => definirForm(null)}
          pronto={() => {
            definirForm(null);
            atualizar();
            avisar('Cadastro salvo com sucesso.');
          }}
        />
      )}
    </>
  );
}
