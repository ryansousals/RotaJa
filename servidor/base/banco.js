import { Prisma, PrismaClient } from '@prisma/client';

export const banco = new PrismaClient();
export async function transacao(fn) {
  for (let tentativa = 0; ; tentativa++) {
    try {
      return await banco.$transaction(fn, {
        isolationLevel: 'Serializable',
      });
    } catch (erro) {
      if (
        erro instanceof Prisma.PrismaClientKnownRequestError &&
        erro.code === 'P2034' &&
        tentativa < 3
      )
        continue;
      throw erro;
    }
  }
}
