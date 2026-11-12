import { z } from 'zod';
import { Falha } from '../dominio/regras.js';
import { banco, fecharCaixa } from '../servicos.js';
import { ator, exigirOperador } from '../seguranca/permissoes.js';
export function registrarCaixas(aplicacao) {
  aplicacao.post('/caixas/fechar', async (requisicao, resposta) => {
    resposta.json(await fecharCaixa(ator(resposta), requisicao.body));
  });
  aplicacao.post('/caixas/:id/quitar', async (requisicao, resposta) => {
    exigirOperador(ator(resposta));
    const d = z
      .object({
        ref_comprovante: z.string().min(5).max(200),
      })
      .parse(requisicao.body);
    const r = await banco.cx_caixa_entregador.updateMany({
      where: {
        id_cx: z.string().uuid().parse(requisicao.params.id),
        st_cx: 'AGUARDANDO_VALIDACAO',
      },
      data: {
        ...d,
        st_cx: 'QUITADO',
        id_usr_val: ator(resposta).id_usr,
        dt_val: new Date(),
      },
    });
    if (!r.count) throw new Falha(409, 'Caixa não está aguardando validação');
    resposta.sendStatus(204);
  });
}
