-- Comissão da central em porcentagem, definida no cadastro da empresa e do entregador.
-- Entregador sem porcentagem (NULL) continua com o ganho fixo do bairro.
ALTER TABLE "emp_empresas" ADD COLUMN "pct_com" DECIMAL(5,2) NOT NULL DEFAULT 0;
ALTER TABLE "ent_entregadores" ADD COLUMN "pct_com" DECIMAL(5,2);
-- Comissão da empresa gravada na conclusão: mudar a porcentagem não altera entregas antigas.
ALTER TABLE "ped_pedidos" ADD COLUMN "vlr_com_emp" DECIMAL(12,2) NOT NULL DEFAULT 0;
