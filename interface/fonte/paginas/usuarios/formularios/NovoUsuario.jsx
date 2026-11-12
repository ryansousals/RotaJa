import { useState } from 'react';
import { Modal } from '../../../componentes/Modal.jsx';
import { Selecao } from '../../../componentes/Selecao.jsx';
import { CadastroForm } from '../../cadastros/formularios/FormularioCadastro.jsx';
import { DadosUsuario } from './EditarUsuario.jsx';
import { perfis } from '../perfis.js';
export function NovoUsuario({ perfilInicial, usuario, fechar, pronto }) {
  const [perfil, definirPerfil] = useState(
      perfilInicial === 'ADMINISTRADOR' && usuario.tp_usr !== 'ADMINISTRADOR'
        ? 'CLIENTES'
        : perfilInicial,
    ),
    [continuar, definirContinuar] = useState(false);
  if (!continuar)
    return (
      <Modal
        titulo="Novo Usuário"
        subtitulo="Selecione o perfil para cadastrar o acesso."
        fechar={fechar}
      >
        <Selecao titulo="Perfil" nome="perfil" valor={perfil} mudar={(v) => definirPerfil(v)}>
          {perfis
            .filter((p) => p !== 'ADMINISTRADOR' || usuario.tp_usr === 'ADMINISTRADOR')
            .map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
        </Selecao>
        <div className="form-rodape">
          <button className="btn primario" onClick={() => definirContinuar(true)}>
            Continuar
          </button>
        </div>
      </Modal>
    );
  if (perfil === 'EMPRESAS' || perfil === 'ENTREGADORES')
    return (
      <CadastroForm
        pagina={perfil === 'EMPRESAS' ? 'empresas' : 'entregadores'}
        usuario={usuario}
        fechar={fechar}
        pronto={() => pronto(perfil)}
      />
    );
  return <DadosUsuario perfil={perfil} fechar={fechar} pronto={() => pronto(perfil)} />;
}
