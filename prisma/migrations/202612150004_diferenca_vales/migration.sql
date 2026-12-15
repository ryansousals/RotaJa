-- Diferença do fechamento vira vale: FALTA desconta do repasse; CREDITO soma no repasse.
CREATE TYPE "tp_vale" AS ENUM ('VALE', 'FALTA', 'CREDITO');
ALTER TABLE "vales" ADD COLUMN "tp_val" "tp_vale" NOT NULL DEFAULT 'VALE';
