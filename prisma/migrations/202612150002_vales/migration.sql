-- Vales retirados pelo entregador durante o turno. Cada vale pertence a um caixa aberto.
CREATE TABLE "vales" (
  "id_val" UUID NOT NULL,
  "id_ent" UUID NOT NULL,
  "id_ab" UUID NOT NULL,
  "id_usr" UUID NOT NULL,
  "vlr_val" NUMERIC(10,2) NOT NULL,
  "obs_val" VARCHAR(200) NOT NULL DEFAULT '',
  "dt_val" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "vales_pkey" PRIMARY KEY ("id_val"),
  CONSTRAINT "vales_valor_positivo" CHECK ("vlr_val" > 0)
);
CREATE INDEX "vales_id_ab_idx" ON "vales"("id_ab");
CREATE INDEX "vales_id_ent_dt_val_idx" ON "vales"("id_ent", "dt_val");
ALTER TABLE "vales" ADD CONSTRAINT "vales_id_ent_fkey" FOREIGN KEY ("id_ent") REFERENCES "ent_entregadores"("id_ent") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "vales" ADD CONSTRAINT "vales_id_ab_fkey" FOREIGN KEY ("id_ab") REFERENCES "ab_aberturas_caixa"("id_ab") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "vales" ADD CONSTRAINT "vales_id_usr_fkey" FOREIGN KEY ("id_usr") REFERENCES "usr_usuarios"("id_usr") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Total de vales no fechamento, incluído na regra que garante o saldo a repassar.
ALTER TABLE "cx_caixa_entregador" ADD COLUMN "vlr_vales" NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK ("vlr_vales" >= 0);
ALTER TABLE "cx_caixa_entregador" DROP CONSTRAINT "cx_saldo_consistente";
ALTER TABLE "cx_caixa_entregador" ADD CONSTRAINT "cx_saldo_consistente" CHECK (
  "vlr_saldo_rep_adm" = "vlr_tot_rec_din" + "vlr_fundo_cx" + "vlr_troco_cx" - "vlr_tot_ganho" - "vlr_parcial_din" - "vlr_vales"
);
