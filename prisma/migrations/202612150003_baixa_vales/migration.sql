-- Baixa do vale: sem data de baixa, ele continua pendente e desconta do repasse do entregador.
ALTER TABLE "vales" ADD COLUMN "dt_bx" TIMESTAMPTZ(3), ADD COLUMN "id_usr_bx" UUID;
ALTER TABLE "vales" ADD CONSTRAINT "vales_id_usr_bx_fkey" FOREIGN KEY ("id_usr_bx") REFERENCES "usr_usuarios"("id_usr") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "vales" ADD CONSTRAINT "vales_baixa_completa" CHECK (("dt_bx" IS NULL) = ("id_usr_bx" IS NULL));

-- O ganho passou a ser pago no repasse, não retido no caixa do dia.
-- Fechamentos antigos, com o ganho já descontado, continuam válidos.
ALTER TABLE "cx_caixa_entregador" DROP CONSTRAINT "cx_saldo_consistente";
ALTER TABLE "cx_caixa_entregador" ADD CONSTRAINT "cx_saldo_consistente" CHECK (
  "vlr_tot_rec_din" + "vlr_fundo_cx" + "vlr_troco_cx" - "vlr_parcial_din" - "vlr_vales" - "vlr_saldo_rep_adm"
    IN (0, "vlr_tot_ganho")
);
