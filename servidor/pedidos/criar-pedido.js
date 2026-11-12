import { createHash } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { Falha } from '../dominio/regras.js';
import { novoPedido } from '../validacoes/novo-pedido.js';
import { transacao } from '../banco/transacao.js';
export async function criarPedido(ator, entrada, idAutor = ator.id_usr) {
  if (ator.tp_usr !== 'REMETENTE')
    throw new Falha(403, 'Apenas remetentes abrem chamados neste endpoint');
  const dados = novoPedido.parse(entrada);
  const resumo = createHash('sha256').update(JSON.stringify(dados)).digest('hex');
  return transacao(async (tx) => {
    const existente = await tx.ped_pedidos.findUnique({
      where: {
        id_usr_chave_idem: {
          id_usr: ator.id_usr,
          chave_idem: dados.chave_idem,
        },
      },
    });
    if (existente) {
      if (existente.resumo_req !== resumo)
        throw new Falha(409, 'Chave de idempotência reutilizada com outros dados');
      return existente;
    }
    const cfg = await tx.cfg_sistema.findUnique({
      where: {
        id_cfg: 1,
      },
    });
    if (cfg && !cfg.st_emp_lig)
      throw new Falha(423, 'O sistema das empresas está desligado pela administração');
    const empresa = await tx.emp_empresas.findUnique({
      where: {
        id_usr: ator.id_usr,
      },
    });
    const bairro = await tx.bai_bairros.findUnique({
      where: {
        id_bai: dados.id_bai,
      },
    });
    if (!empresa?.st_atv || empresa.dt_exc) throw new Falha(403, 'Empresa inativa ou ausente');
    if (!bairro?.st_atv || bairro.dt_exc)
      throw new Falha(422, 'Selecione um bairro permitido e ativo');
    if (bairro.st_sob_consulta)
      throw new Falha(422, 'Bairro sob consulta: solicite à administração a definição da taxa');
    const tarifa =
      (await tx.tx_taxas_empresas.findUnique({
        where: {
          id_emp_id_bai: {
            id_emp: empresa.id_emp,
            id_bai: bairro.id_bai,
          },
        },
      })) ?? bairro;
    const taxa = tarifa.vlr_tx_ent.times(dados.st_ret ? 2 : 1);
    const total = new Prisma.Decimal(dados.vlr_cobrar ?? 0);
    if (dados.st_pag === 'A_RECEBER' && total.lessThan(taxa))
      throw new Falha(422, 'O total a recolher deve incluir a taxa de entrega');
    const ganho = bairro.vlr_ganho_ent.times(dados.st_ret ? 2 : 1);
    const pedido = await tx.ped_pedidos.create({
      data: {
        ...dados,
        id_usr: ator.id_usr,
        id_emp: empresa.id_emp,
        resumo_req: resumo,
        end_loja: {
          logradouro: empresa.log_emp,
          numero: empresa.num_emp,
          complemento: empresa.cmp_emp,
          bairro: empresa.bai_emp,
          cidade: empresa.cid_emp,
          uf: empresa.uf_emp,
        },
        vlr_tx: taxa,
        vlr_ganho_ent: ganho,
        vlr_prod: dados.st_pag === 'A_RECEBER' ? total.minus(taxa) : 0,
        vlr_cobrar: total,
      },
    });
    await tx.log_historico_pedidos.create({
      data: {
        id_ped: pedido.id_ped,
        id_usr: idAutor,
        acao: 'CRIACAO',
        dados_nov: {
          st_ped: pedido.st_ped,
          vlr_tx: taxa.toFixed(2),
        },
      },
    });
    return pedido;
  });
}
