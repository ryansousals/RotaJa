-- Zera o banco LOCAL e deixa 3 acessos. Use pelo limpar-banco.bat, que salva uma copia antes.
-- Ficam: bairros, tarifas padrao e configuracoes do sistema.
BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM usr_usuarios
    WHERE eml_usr = 'adm@rotaja.com' AND tp_usr = 'ADMINISTRADOR' AND st_atv
  ) THEN
    RAISE EXCEPTION 'adm@rotaja.com nao existe ou esta inativo: nada foi apagado';
  END IF;
END $$;

-- Sem CASCADE: se surgir uma tabela nova ligada a estas, o comando para em vez de apagar a mais.
TRUNCATE vales, mov_movimentos_caixa, trc_trocos, ab_aberturas_caixa, ger_fechamentos_caixa,
  log_historico_pedidos, ped_pedidos, cx_caixa_entregador, rep_repasses_lojas,
  tx_taxas_empresas, ent_entregadores, emp_empresas;
DELETE FROM usr_usuarios WHERE eml_usr <> 'adm@rotaja.com';

-- Os dois acessos novos comecam com a mesma senha do administrador.
INSERT INTO usr_usuarios (id_usr, nom_usr, eml_usr, sen_hash, tp_usr)
SELECT gen_random_uuid(), n.nome, n.email, a.sen_hash, n.tipo::tp_usuario
FROM usr_usuarios a,
  (VALUES ('Entregador', 'entregador@rotaja.com', 'ENTREGADOR'),
          ('Empresa', 'empresa@rotaja.com', 'REMETENTE')) AS n (nome, email, tipo)
WHERE a.eml_usr = 'adm@rotaja.com';

-- CPF, CNPJ, placa e telefones ficticios: corrija em Entregadores e Empresas.
INSERT INTO ent_entregadores (id_ent, id_usr, doc_cpf, pla_moto, tel_ent)
SELECT gen_random_uuid(), id_usr, '11144477735', 'ABC1D23', '89999990001'
FROM usr_usuarios WHERE eml_usr = 'entregador@rotaja.com';

INSERT INTO emp_empresas (id_emp, id_usr, tp_pes, raz_soc, nom_fan, doc_emp,
  log_emp, num_emp, bai_emp, cid_emp, uf_emp, tel_emp)
SELECT gen_random_uuid(), id_usr, 'JURIDICA', 'Empresa', 'Empresa', '11222333000181',
  'Rua a definir', 'S/N', 'Centro', 'Floriano', 'PI', '89999990002'
FROM usr_usuarios WHERE eml_usr = 'empresa@rotaja.com';

COMMIT;

SELECT nom_usr AS nome, eml_usr AS email, tp_usr AS tipo FROM usr_usuarios ORDER BY tp_usr;
