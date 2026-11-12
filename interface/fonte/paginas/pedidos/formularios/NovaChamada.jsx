import { useEffect, useRef, useState } from 'react';
import { Bike } from 'lucide-react';
import { api } from '../../../servicos/cliente-api.js';
import { reais } from '../../../utilitarios/formatacao.js';
import { Campo } from '../../../componentes/Campo.jsx';
import { Formulario } from '../../../componentes/Formulario.jsx';
import { Modal } from '../../../componentes/Modal.jsx';
import { Selecao } from '../../../componentes/Selecao.jsx';
export function NovoPedido({ fechar, pronto }) {
  const [bairros, definirBairros] = useState([]),
    [bairro, definirBairro] = useState(''),
    [retorno, definirRetorno] = useState(false);
  const [erro, definirErro] = useState(''),
    [ocupado, definirOcupado] = useState(false),
    [carregando, definirCarregando] = useState(true);
  const assinatura = useRef(null);
  const [pagamento, definirPagamento] = useState('PAGO');
  useEffect(() => {
    api('/bairros')
      .then((b) => {
        definirBairros(b.filter((v) => v.st_atv));
      })
      .catch((e) => definirErro(e.message))
      .finally(() => definirCarregando(false));
  }, []);
  const b = bairros.find((b) => b.id_bai === bairro);
  return (
    <Modal
      titulo="Nova chamada"
      subtitulo="Informe os dados da coleta ou entrega."
      fechar={fechar}
      largo
    >
      <Formulario
        ocupado={ocupado || carregando}
        impedido={!!b?.st_sob_consulta}
        erro={erro}
        rotulo="Abrir chamada"
        enviar={async (d) => {
          definirOcupado(true);
          definirErro('');
          try {
            const campos = {
              ...d,
            };
            if (!campos.cmp_dest) delete campos.cmp_dest;
            if (!campos.ref_dest) delete campos.ref_dest;
            const resumo = JSON.stringify(d);
            if (assinatura.current?.resumo !== resumo)
              assinatura.current = {
                resumo,
                chave: crypto.randomUUID(),
              };
            const pedido = {
              ...campos,
              ...(campos.st_pag === 'A_RECEBER'
                ? {
                    vlr_cobrar: Number(campos.vlr_cobrar).toFixed(2),
                  }
                : {}),
              st_ret: campos.st_ret === 'true',
              chave_idem: assinatura.current.chave,
            };
            await api('/pedidos', pedido);
            pronto();
          } catch (e) {
            definirErro(e.message);
          } finally {
            definirOcupado(false);
          }
        }}
      >
        <Campo titulo="Nome completo do destinatário" nome="nom_dest" />
        <Campo
          titulo="Telefone com DDD (somente números)"
          nome="tel_dest"
          tipo="tel"
          padrao="[+]?[0-9]{10,15}"
        />
        <Selecao titulo="Bairro permitido" nome="id_bai" mudar={definirBairro}>
          <option value="" disabled>
            {carregando ? 'Carregando bairros…' : 'Selecione um bairro'}
          </option>
          {bairros.map((b) => (
            <option key={b.id_bai} value={b.id_bai}>
              {b.nom_bai}
              {b.st_sob_consulta ? ' — Sob consulta' : ''}
            </option>
          ))}
        </Selecao>
        <Campo titulo="Rua / Logradouro" nome="log_dest" />
        <Campo titulo="Número" nome="num_dest" />
        <Campo titulo="Complemento" nome="cmp_dest" obrigatorio={false} />
        <Campo titulo="Ponto de referência" nome="ref_dest" obrigatorio={false} />
        <Selecao titulo="Tipo de endereço" nome="tp_end" valor="ENTREGA">
          <option value="ENTREGA">Entrega — da loja para o destinatário</option>
          <option value="ORIGEM">Origem — do destinatário para a loja</option>
        </Selecao>
        <div className="campo">
          <span>Com Retorno?</span>
          <input type="hidden" name="st_ret" value={String(retorno)} />
          <button
            type="button"
            role="switch"
            aria-label="Com Retorno?"
            aria-checked={retorno}
            className={`usuario-switch ${retorno ? 'ligado' : 'desligado'}`}
            onClick={() => definirRetorno((v) => !v)}
          >
            <span />
          </button>
        </div>
        <Selecao titulo="Pagamento" nome="st_pag" valor="PAGO" mudar={definirPagamento}>
          <option value="PAGO">Pago na loja</option>
          <option value="A_RECEBER">A receber no local</option>
        </Selecao>
        <>
          {pagamento === 'A_RECEBER' && (
            <>
              <Selecao titulo="Forma de pagamento" nome="tp_pag_prev">
                <option value="" disabled>
                  Selecione
                </option>
                <option value="DINHEIRO">Dinheiro</option>
                <option value="PIX_LOJA">PIX para a loja</option>
                <option value="CARTAO_LOJA">Cartão para a loja</option>
                <option value="ONLINE_LOJA">Pagamento online para a loja</option>
              </Selecao>
              <Campo
                titulo="Total a recolher, incluindo entrega (R$)"
                nome="vlr_cobrar"
                tipo="number"
                passo="0.01"
                min={String(b ? Number(b.vlr_tx_ent) * (retorno ? 2 : 1) : 0)}
              />
              <div className="aviso">
                A taxa abaixo já está incluída no total informado. Ela não será somada novamente.
              </div>
            </>
          )}
        </>
        <div className="orcamento">
          <Bike size={20} />
          <div>
            <strong>Taxa de entrega</strong>
            <small>
              {retorno
                ? 'Com retorno: duas vezes a taxa normal.'
                : 'Taxa calculada pelo bairro selecionado.'}
            </small>
          </div>
          <strong>
            {b?.st_sob_consulta
              ? 'Sob consulta — contate a administração'
              : b
                ? reais(Number(b.vlr_tx_ent) * (retorno ? 2 : 1))
                : 'Selecione o bairro'}
          </strong>
        </div>
        {!carregando && !bairros.length && (
          <p className="aviso erro">Cadastre um bairro ativo antes de abrir chamados.</p>
        )}
      </Formulario>
    </Modal>
  );
}
