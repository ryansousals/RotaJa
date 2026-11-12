import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { Falha } from '../dominio/regras.js';
export function registrarErros(aplicacao) {
  aplicacao.use((erro, _req, resposta, _next) => {
    if (erro instanceof ZodError) {
      resposta.status(422).json({
        erro: 'Dados inválidos',
        campos: erro.flatten(),
      });
      return;
    }
    if (erro instanceof Falha) {
      resposta.status(erro.codigo).json({
        erro: erro.message,
      });
      return;
    }
    if (erro instanceof Prisma.PrismaClientKnownRequestError) {
      const codigo =
        erro.code === 'P2025' ? 404 : ['P2002', 'P2034'].includes(erro.code) ? 409 : 422;
      const alvo = String(erro.meta?.target ?? '');
      const duplicado = alvo.includes('eml_usr')
        ? 'Este e-mail já está cadastrado. Use outro e-mail ou consulte o usuário existente.'
        : alvo.includes('doc_emp')
          ? 'Este CPF/CNPJ já pertence a uma empresa cadastrada, inclusive se excluída. Consulte o cadastro existente.'
          : alvo.includes('id_usr')
            ? 'Este usuário já está vinculado a um cadastro.'
            : 'Já existe um cadastro com estes dados. Confira os campos e tente novamente.';
      resposta.status(codigo).json({
        erro:
          erro.code === 'P2002'
            ? duplicado
            : erro.code === 'P2025'
              ? 'Cadastro não encontrado ou já excluído. Atualize a lista.'
              : erro.code === 'P2034'
                ? 'Outra alteração ocorreu ao mesmo tempo. Tente novamente.'
                : 'Não foi possível salvar: confira os dados e vínculos do cadastro.',
      });
      return;
    }
    console.error('Falha interna na requisição');
    resposta.status(500).json({
      erro: 'Erro interno',
    });
  });
}
