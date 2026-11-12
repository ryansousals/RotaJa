import { z } from 'zod';
export const texto = z.string().trim().min(1).max(200);
export const dinheiro = z.string().regex(/^\d{1,9}(\.\d{1,2})?$/);
export const novoPedido = z
  .object({
    id_bai: z.string().uuid(),
    chave_idem: z.string().min(8).max(100),
    nom_dest: texto,
    tel_dest: z.string().regex(/^\+?[0-9]{10,15}$/),
    log_dest: texto,
    num_dest: texto,
    cmp_dest: texto.optional(),
    ref_dest: texto.optional(),
    tp_end: z.enum(['ENTREGA', 'ORIGEM']),
    st_ret: z.boolean(),
    st_pag: z.enum(['PAGO', 'A_RECEBER']),
    vlr_cobrar: dinheiro.optional(),
    tp_pag_prev: z.enum(['DINHEIRO', 'PIX_LOJA', 'CARTAO_LOJA', 'ONLINE_LOJA']).optional(),
  })
  .strict()
  .superRefine((d, ctx) => {
    if (d.st_pag === 'A_RECEBER' && (!d.vlr_cobrar || !d.tp_pag_prev))
      ctx.addIssue({
        code: 'custom',
        message: 'Informe o total a recolher e a forma de pagamento',
      });
    if (d.st_pag === 'PAGO' && (d.vlr_cobrar !== undefined || d.tp_pag_prev !== undefined))
      ctx.addIssue({
        code: 'custom',
        message: 'Chamado pago não recebe valor nem forma de cobrança',
      });
  });
