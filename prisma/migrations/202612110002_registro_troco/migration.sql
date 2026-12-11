-- Troco total registrado pela central; entregas de troco aos entregadores descontam dele.
CREATE TABLE "trc_trocos" (
  "id_trc" UUID NOT NULL,
  "vlr_trc" DECIMAL(12,2) NOT NULL,
  "obs_trc" TEXT NOT NULL DEFAULT '',
  "dt_trc" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "id_usr" UUID NOT NULL,
  CONSTRAINT "trc_trocos_pkey" PRIMARY KEY ("id_trc")
);
CREATE INDEX "trc_trocos_dt_trc_idx" ON "trc_trocos"("dt_trc");
ALTER TABLE "trc_trocos" ADD CONSTRAINT "trc_trocos_id_usr_fkey" FOREIGN KEY ("id_usr") REFERENCES "usr_usuarios"("id_usr") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "mov_movimentos_caixa" ADD COLUMN "id_trc" UUID;
ALTER TABLE "mov_movimentos_caixa" ADD CONSTRAINT "mov_movimentos_caixa_id_trc_fkey" FOREIGN KEY ("id_trc") REFERENCES "trc_trocos"("id_trc") ON DELETE SET NULL ON UPDATE CASCADE;
