import { data, reais } from '../../../utilitarios/formatacao.js';
import { Indicador } from '../../../componentes/Indicador.jsx';
export function TabelaCaixas({ caixas, op, detalhe, quitar }) {
  return (
    <div className="tabela-scroll">
      <table>
        <thead>
          <tr>
            <th>Entregador</th>
            <th>Fechamento</th>
            <th>Diferença</th>
            <th>Situação</th>
            <th>Ações</th>
          </tr>
        </thead>
        <tbody>
          {caixas.map((c) => (
            <tr key={c.id_cx}>
              <td>{c.entregador.usuario.nom_usr}</td>
              <td>{data(c.dt_fim)}</td>
              <td className={Number(c.conferencia?.diferenca) < 0 ? 'valor-negativo' : ''}>
                {c.conferencia ? reais(c.conferencia.diferenca) : 'Sem conferência'}
              </td>
              <td>
                <Indicador valor={c.st_cx} />
              </td>
              <td>
                <button className="btn compacto" onClick={() => detalhe(c)}>
                  Detalhes
                </button>
                {op && c.st_cx !== 'QUITADO' && (
                  <button className="btn compacto" onClick={() => quitar(c)}>
                    Validar quitação
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
