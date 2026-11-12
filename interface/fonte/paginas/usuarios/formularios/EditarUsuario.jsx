import { useState } from 'react';
import { api } from '../../../servicos/cliente-api.js';
import { Campo } from '../../../componentes/Campo.jsx';
import { Formulario } from '../../../componentes/Formulario.jsx';
import { Modal } from '../../../componentes/Modal.jsx';
export function DadosUsuario({ registro, fechar, pronto, perfil = 'CLIENTES' }) {
  const [erro, definirErro] = useState(''),
    [ocupado, definirOcupado] = useState(false);
  return (
    <Modal
      titulo={registro ? 'Editar usuário' : 'Novo Usuário'}
      subtitulo={
        registro ? 'Atualize os dados de acesso.' : 'Defina os dados de acesso do usuário.'
      }
      fechar={fechar}
    >
      <Formulario
        erro={erro}
        ocupado={ocupado}
        rotulo={registro ? 'Salvar alterações' : 'Cadastrar usuário'}
        enviar={async (d) => {
          definirOcupado(true);
          definirErro('');
          try {
            if (!d.senha) delete d.senha;
            await api(
              registro ? '/usuarios/' + registro.id_usr : '/usuarios',
              {
                ...d,
                ...(!registro
                  ? {
                      tp_usr: perfil === 'ADMINISTRADOR' ? 'ADMINISTRADOR' : 'REMETENTE',
                    }
                  : {}),
              },
              registro ? 'PATCH' : 'POST',
            );
            pronto();
          } catch (e) {
            definirErro(e.message);
          } finally {
            definirOcupado(false);
          }
        }}
      >
        <Campo titulo="Nome completo" nome="nom_usr" valor={registro?.nom_usr} />
        <Campo titulo="E-mail de acesso" nome="eml_usr" tipo="email" valor={registro?.eml_usr} />
        <Campo
          titulo={
            registro
              ? 'Nova senha (opcional, mínimo 16 caracteres)'
              : 'Senha inicial (mínimo 16 caracteres)'
          }
          nome="senha"
          tipo="password"
          obrigatorio={!registro}
          padrao=".{16,100}"
        />
        {registro && (
          <p className="aviso">
            Deixe a senha vazia para mantê-la. Ao alterar a senha, as sessões existentes serão
            encerradas.
          </p>
        )}
      </Formulario>
    </Modal>
  );
}
