import { data, reais } from '../../../utilitarios/formatacao.js';
import { tipoMov } from '../configuracao-registro.js';
export function Movimentos({ lista }) {
  return (
    <div className="tabela-scroll">
      <table>
        <thead>
          <tr>
            <th>Horário</th>
            <th>Entregador</th>
            <th>Tipo</th>
            <th>Dinheiro</th>
            <th>Pix</th>
            <th>Cartão</th>
            <th>Online</th>
            <th>Observação / autor</th>
          </tr>
        </thead>
        <tbody>
          {lista.map((m) => (
            <tr key={m.id_mov}>
              <td>{data(m.dt_mov)}</td>
              <td>{m.abertura.entregador.usuario.nom_usr}</td>
              <td>{tipoMov[m.tp_mov]}</td>
              {['dinheiro', 'pix', 'cartao', 'online'].map((k) => (
                <td key={k}>{reais(m.valores[k])}</td>
              ))}
              <td>
                {m.obs_mov}
                <small className="celula-detalhe">{m.autor.nom_usr}</small>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
