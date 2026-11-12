import { z } from 'zod';
import { banco, transacao } from '../servicos.js';
import { Falha } from '../dominio/regras.js';
export async function validarAcessoEmpresa(a) {
  if (a.tp_usr !== 'REMETENTE') return;
  const empresa = await banco.emp_empresas.findUnique({
    where: {
      id_usr: a.id_usr,
    },
  });
  if (!empresa?.st_atv || empresa.dt_exc)
    throw new Falha(423, 'Empresa inativa ou excluída. Entre em contato com a administração.');
  const cfg = await banco.cfg_sistema.findUnique({
    where: {
      id_cfg: 1,
    },
  });
  if (cfg && !cfg.st_emp_lig)
    throw new Falha(
      423,
      'O acesso das empresas está temporariamente desligado pela administração.',
    );
}
export function registrarControle(aplicacao, io) {
  aplicacao.get('/sistema/empresas', async (_req, resposta) => {
    if (resposta.locals.ator.tp_usr !== 'ADMINISTRADOR')
      throw new Falha(403, 'Somente o administrador controla o sistema');
    resposta.json(
      await banco.cfg_sistema.findUniqueOrThrow({
        where: {
          id_cfg: 1,
        },
      }),
    );
  });
  aplicacao.patch('/sistema/empresas', async (requisicao, resposta) => {
    const a = resposta.locals.ator;
    if (a.tp_usr !== 'ADMINISTRADOR')
      throw new Falha(403, 'Somente o administrador controla o sistema');
    const d = z
      .object({
        st_emp_lig: z.boolean(),
        versao: z.number().int().nonnegative(),
      })
      .strict()
      .parse(requisicao.body);
    const cfg = await transacao(async (tx) => {
      const r = await tx.cfg_sistema.updateMany({
        where: {
          id_cfg: 1,
          versao: d.versao,
        },
        data: {
          st_emp_lig: d.st_emp_lig,
          versao: {
            increment: 1,
          },
          id_usr_alt: a.id_usr,
        },
      });
      if (!r.count)
        throw new Falha(
          409,
          'O controle foi alterado por outro administrador. Atualize e tente novamente.',
        );
      return tx.cfg_sistema.findUniqueOrThrow({
        where: {
          id_cfg: 1,
        },
      });
    });
    if (!cfg.st_emp_lig) {
      io.to('empresas').emit('acesso:bloqueado', {
        mensagem: 'O sistema das empresas foi desligado pela administração.',
      });
      io.in('empresas').disconnectSockets(true);
    }
    resposta.json(cfg);
  });
  aplicacao.delete('/entregadores/:id', async (requisicao, resposta) => {
    if (resposta.locals.ator.tp_usr !== 'ADMINISTRADOR')
      throw new Falha(403, 'Somente o administrador pode excluir entregadores');
    const id_ent = z.string().uuid().parse(requisicao.params.id);
    const ent = await transacao(async (tx) => {
      const e = await tx.ent_entregadores.findUniqueOrThrow({
        where: {
          id_ent,
        },
      });
      if (
        await tx.ab_aberturas_caixa.count({
          where: {
            id_ent,
            id_cx: null,
          },
        })
      )
        throw new Falha(409, 'Não é possível excluir: o entregador possui caixa aberto');
      if (
        await tx.cx_caixa_entregador.count({
          where: {
            id_ent,
            st_cx: {
              not: 'QUITADO',
            },
          },
        })
      )
        throw new Falha(409, 'Não é possível excluir: existem fechamentos financeiros pendentes');
      if (
        await tx.ped_pedidos.count({
          where: {
            id_ent,
            OR: [
              {
                st_ped: {
                  notIn: ['CONCLUIDO', 'CANCELADO'],
                },
              },
              {
                st_ped: 'CONCLUIDO',
                id_cx: null,
              },
            ],
          },
        })
      )
        throw new Falha(
          409,
          'Não é possível excluir: existem entregas em andamento ou valores ainda não acertados',
        );
      await tx.ent_entregadores.update({
        where: {
          id_ent,
        },
        data: {
          st_atv: false,
          dt_exc: e.dt_exc ?? new Date(),
        },
      });
      await tx.usr_usuarios.update({
        where: {
          id_usr: e.id_usr,
        },
        data: {
          st_atv: false,
        },
      });
      return e;
    });
    io.to('usr:' + ent.id_usr).emit('acesso:bloqueado', {
      mensagem: 'Cadastro de entregador excluído pela administração.',
    });
    io.in('usr:' + ent.id_usr).disconnectSockets(true);
    resposta.sendStatus(204);
  });
  aplicacao.delete('/empresas/:id', async (requisicao, resposta) => {
    if (resposta.locals.ator.tp_usr !== 'ADMINISTRADOR')
      throw new Falha(403, 'Somente o administrador pode excluir empresas');
    const id_emp = z.string().uuid().parse(requisicao.params.id);
    const empresa = await transacao(async (tx) => {
      const e = await tx.emp_empresas.findUniqueOrThrow({
        where: {
          id_emp,
        },
      });
      if (!e.dt_exc)
        await tx.emp_empresas.update({
          where: {
            id_emp,
          },
          data: {
            st_atv: false,
            dt_exc: new Date(),
          },
        });
      await tx.usr_usuarios.update({
        where: {
          id_usr: e.id_usr,
        },
        data: {
          st_atv: false,
        },
      });
      return e;
    });
    io.to(`usr:${empresa.id_usr}`).emit('acesso:bloqueado', {
      mensagem: 'Esta empresa foi excluída da operação. Contate a administração.',
    });
    io.in(`usr:${empresa.id_usr}`).disconnectSockets(true);
    resposta.sendStatus(204);
  });
}
