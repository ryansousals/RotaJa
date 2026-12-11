-- Número da bag e da maquininha entregues ao entregador na abertura do caixa.
ALTER TABLE "ab_aberturas_caixa"
  ADD COLUMN "num_bag" VARCHAR(20) NOT NULL DEFAULT '',
  ADD COLUMN "num_maq" VARCHAR(20) NOT NULL DEFAULT '';
