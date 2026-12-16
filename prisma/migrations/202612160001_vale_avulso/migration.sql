-- Vale avulso: lançado direto no Histórico de Vales, sem pertencer a um caixa.
ALTER TABLE "vales" ALTER COLUMN "id_ab" DROP NOT NULL;
