import { Modal } from '../../../componentes/Modal.jsx';
import { data, reais } from '../../../utilitarios/formatacao.js';

export function DetalhesAbertura({ abertura: a, sair }) {
  const itens = [
    ['Valor', reais(a.vlr_ab)],
    ['Bag', a.num_bag || '—'],
    ['Maquininha', a.num_maq || '—'],
    ['Situação', a.id_cx ? 'Fechado' : 'Aberto'],
    ['Aberto em', data(a.dt_ab)],
    ['Responsável', a.autor.nom_usr],
    ['Observações', a.obs_ab || '—'],
  ];
  return (
    <Modal titulo="Abertura de caixa" subtitulo={a.entregador.usuario.nom_usr} fechar={sair}>
      <dl className="lista-detalhes">
        {itens.map(([titulo, valor]) => (
          <div key={titulo}>
            <dt>{titulo}</dt>
            <dd>{valor}</dd>
          </div>
        ))}
      </dl>
    </Modal>
  );
}
