import { hash } from 'bcryptjs';
import { z } from 'zod';
import { Falha } from '../dominio/regras.js';
import { banco } from '../servicos.js';
import { ator, exigirOperador } from '../seguranca/permissoes.js';
export function registrarCadastroUsuarios(aplicacao) {
  aplicacao.post('/usuarios', async (requisicao, resposta) => {
    exigirOperador(ator(resposta));
    const d = z
      .object({
        nom_usr: z.string().min(3).max(150),
        eml_usr: z.string().email(),
        senha: z.string().min(16).max(100),
        tp_usr: z.enum(['ADMINISTRADOR', 'OPERADOR', 'REMETENTE', 'ENTREGADOR']),
      })
      .parse(requisicao.body);
    if (
      ['ADMINISTRADOR', 'OPERADOR'].includes(d.tp_usr) &&
      ator(resposta).tp_usr !== 'ADMINISTRADOR'
    )
      throw new Falha(403, 'Somente administrador cria acessos administrativos');
    const { senha, ...dados } = d;
    resposta.status(201).json(
      await banco.usr_usuarios.create({
        data: {
          ...dados,
          eml_usr: dados.eml_usr.toLowerCase(),
          sen_hash: await hash(senha, 12),
        },
        select: {
          id_usr: true,
          nom_usr: true,
          tp_usr: true,
        },
      }),
    );
  });
}
