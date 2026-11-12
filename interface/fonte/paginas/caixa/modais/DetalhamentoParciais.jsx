import { Modal } from '../../../componentes/Modal.jsx';
import { nomes } from '../configuracao-registro.js';
import { reais } from '../../../utilitarios/formatacao.js';
import { Movimentos } from '../componentes/TabelaMovimentos.jsx';
export function DetalhamentoParciais({ visao, definirVisao, dados }) {
  return (
    <Modal
      titulo="Detalhamento dos acertos parciais"
      subtitulo={visao.entregador.usuario.nom_usr}
      fechar={() => definirVisao(null)}
    >
      <div className="totais-caixa">
        {Object.entries(nomes).map(([k, n]) => (
          <div key={k}>
            <small>{n}</small>
            <strong>{reais(visao.parcial[k])}</strong>
          </div>
        ))}
      </div>
      <p>Total do turno: {reais(visao.total_parcial)}</p>
      <Movimentos
        lista={dados.movimentos.filter(
          (m) => m.tp_mov === 'PARCIAL' && m.abertura.id_ab === visao.id_ab,
        )}
      />
      <small>Histórico abaixo limitado ao dia selecionado; total inclui todo o turno.</small>
    </Modal>
  );
}
