import { banco } from '../base/banco.js';
import { Falha } from '../base/regras.js';

export async function validarAcessoEmpresa(a) {
  if (a.tp_usr !== 'REMETENTE') return;
  const empresa = await banco.emp_empresas.findUnique({
    where: {
      id_usr: a.id_usr,
    },
  });
  if (!empresa?.st_atv || empresa.dt_exc)
    throw new Falha(423, 'Empresa inativa ou excluída. Entre em contato com a administração.');
  const cfg = await banco.cfg_sistema.findUnique({
    where: {
      id_cfg: 1,
    },
  });
  if (cfg && !cfg.st_emp_lig)
    throw new Falha(
      423,
      'O acesso das empresas está temporariamente desligado pela administração.',
    );
}
