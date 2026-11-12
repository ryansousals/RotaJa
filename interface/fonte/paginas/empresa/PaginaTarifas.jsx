import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { api } from '../../servicos/cliente-api.js';
import { reais } from '../../utilitarios/formatacao.js';
export function TarifasConsulta() {
  const [bairros, definirBairros] = useState([]),
    [busca, definirBusca] = useState(''),
    [erro, definirErro] = useState(''),
    [carregando, definirCarregando] = useState(true);
  useEffect(() => {
    api('/bairros')
      .then(definirBairros)
      .catch((e) => definirErro(e.message))
      .finally(() => definirCarregando(false));
  }, []);
  return (
    <>
      <div className="pagina-titulo">
        <div>
          <span className="sobretitulo">ÁREA DE ATENDIMENTO</span>
          <h1>Minhas tarifas</h1>
          <p>Valores de entrega definidos para a sua loja.</p>
        </div>
      </div>
      <div className="aviso">
        <ShieldCheck size={18} />
        Somente o administrador pode alterar as taxas. Para solicitar uma revisão, entre em contato
        com a central.
      </div>
      <section className="cartao">
        <div className="secao-cab">
          <h2>Bairros atendidos</h2>
          <label className="pesquisa">
            <input
              aria-label="Buscar bairro"
              placeholder="Buscar bairro ou cidade"
              value={busca}
              onChange={(e) => definirBusca(e.target.value)}
            />
          </label>
        </div>
        {erro && (
          <p role="alert" className="aviso erro">
            {erro}
          </p>
        )}
        <div className="tabela-scroll">
          <table>
            <thead>
              <tr>
                <th>Bairro</th>
                <th>Cidade</th>
                <th>Taxa de entrega</th>
                <th>Entrega com retorno</th>
              </tr>
            </thead>
            <tbody>
              {bairros
                .filter((b) =>
                  (b.nom_bai + ' ' + b.cid_bai).toLowerCase().includes(busca.toLowerCase()),
                )
                .map((b) => (
                  <tr key={b.id_bai}>
                    <td>{b.nom_bai}</td>
                    <td>
                      {b.cid_bai} / {b.uf_bai}
                    </td>
                    <td>{b.st_sob_consulta ? 'Sob consulta' : reais(b.vlr_tx_ent)}</td>
                    <td>{b.st_sob_consulta ? 'Sob consulta' : reais(Number(b.vlr_tx_ent) * 2)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        {carregando && <p className="carregando">Consultando tarifas…</p>}
      </section>
    </>
  );
}
