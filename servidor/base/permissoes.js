import { Falha, operador } from './regras.js';
export const ator = (r) => r.locals.ator;
export const exigirOperador = (a) => {
  if (!operador(a.tp_usr)) throw new Falha(403, 'Acesso restrito à operação');
};
export const exigir = (r) => {
  exigirOperador(ator(r));
  return ator(r);
};
