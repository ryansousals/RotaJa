import { useState } from 'react';
import { Bike, Building2, ShieldCheck } from 'lucide-react';
import { api } from '../../../servicos/cliente-api.js';
import { Campo } from '../../../componentes/Campo.jsx';
import { Formulario } from '../../../componentes/Formulario.jsx';
import { Modal } from '../../../componentes/Modal.jsx';
import { Selecao } from '../../../componentes/Selecao.jsx';
import { config } from '../configuracao.js';
export function CadastroForm({ pagina, registro, usuario, fechar, pronto }) {
  const [erro, definirErro] = useState(''),
    [ocupado, definirOcupado] = useState(false);
  const c = config[pagina],
    emp = registro,
    ent = registro,
    bai = registro;
  const credenciais = !registro && ['empresas', 'entregadores'].includes(pagina);
  return (
    <Modal
      titulo={`${registro ? 'Editar' : 'Cadastrar'} ${c.singular}`}
      subtitulo={
        credenciais
          ? 'O acesso do parceiro será criado junto com este cadastro.'
          : 'Mantenha os dados da sua operação atualizados.'
      }
      fechar={fechar}
      largo
    >
      <Formulario
        erro={erro}
        ocupado={ocupado}
        enviar={async (d) => {
          definirOcupado(true);
          definirErro('');
          try {
            const id = registro
              ? 'id_emp' in registro
                ? registro.id_emp
                : 'id_ent' in registro
                  ? registro.id_ent
                  : 'id_bai' in registro
                    ? registro.id_bai
                    : registro.id_usr
              : '';
            const rota = registro
              ? `/${pagina}/${id}`
              : pagina === 'empresas'
                ? '/cadastros/empresa'
                : pagina === 'entregadores'
                  ? '/cadastros/entregador'
                  : '/' + pagina;
            await api(
              rota,
              {
                ...d,
                ...(d.pct_com === '' ? { pct_com: null } : {}),
                ...(pagina === 'bairros'
                  ? {
                      st_sob_consulta: d.st_sob_consulta === 'true',
                      vlr_tx_ret: d.vlr_tx_ent,
                      vlr_ganho_ret: d.vlr_ganho_ent,
                    }
                  : {}),
                ...(registro && pagina === 'entregadores'
                  ? {
                      st_atv: registro.st_atv,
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
        {(credenciais || pagina === 'usuarios') && (
          <>
            <div className="form-secao">
              <ShieldCheck size={16} />
              Dados de acesso
            </div>
            <Campo titulo="Nome do responsável" nome="nom_usr" />
            <Campo titulo="E-mail de acesso" nome="eml_usr" tipo="email" />
            <Campo
              titulo="Senha inicial (mínimo 5 caracteres)"
              nome="senha"
              tipo="password"
              padrao=".{5,100}"
            />
            {pagina === 'usuarios' && (
              <Selecao titulo="Perfil de acesso" nome="tp_usr" valor="REMETENTE">
                <option value="REMETENTE">Cliente / Remetente</option>
                <option value="ENTREGADOR">Entregador</option>
                {usuario.tp_usr === 'ADMINISTRADOR' && <option value="OPERADOR">Operador</option>}
              </Selecao>
            )}
            <div className="aviso">
              Compartilhe os dados de acesso com o responsável por um canal seguro.
              {pagina === 'usuarios'
                ? ' Para criar usuário e perfil de parceiro juntos, use os cadastros de empresas ou entregadores.'
                : ''}
            </div>
          </>
        )}
        {pagina === 'empresas' && (
          <>
            <div className="form-secao">
              <Building2 size={16} />
              Dados da empresa
            </div>
            <Campo titulo="Nome fantasia" nome="nom_fan" valor={emp?.nom_fan} />
            <Campo titulo="Razão social / Nome completo" nome="raz_soc" valor={emp?.raz_soc} />
            <Selecao titulo="Tipo de pessoa" nome="tp_pes" valor={emp?.tp_pes ?? 'JURIDICA'}>
              <option value="JURIDICA">Pessoa jurídica</option>
              <option value="FISICA">Pessoa física</option>
            </Selecao>
            <Campo
              titulo="CPF ou CNPJ (somente números)"
              nome="doc_emp"
              valor={emp?.doc_emp}
              padrao="[0-9]{11}|[0-9]{14}"
            />
            <Campo
              titulo="Telefone com DDD"
              nome="tel_emp"
              valor={emp?.tel_emp}
              padrao="[+]?[0-9]{10,15}"
            />
            <Campo titulo="Rua / Logradouro" nome="log_emp" valor={emp?.log_emp} />
            <Campo titulo="Número" nome="num_emp" valor={emp?.num_emp} />
            <Campo titulo="Complemento" nome="cmp_emp" valor={emp?.cmp_emp} obrigatorio={false} />
            <Campo titulo="Bairro da loja" nome="bai_emp" valor={emp?.bai_emp} />
            <Campo titulo="Cidade" nome="cid_emp" valor={emp?.cid_emp} />
            <Campo titulo="UF" nome="uf_emp" valor={emp?.uf_emp} padrao="[A-Z]{2}" />
            {(!registro || usuario.tp_usr === 'ADMINISTRADOR') && (
              <Campo
                titulo="Comissão da central (%)"
                nome="pct_com"
                tipo="number"
                passo="0.01"
                min="0"
                max="100"
                valor={emp?.pct_com ?? ''}
              />
            )}
          </>
        )}
        {pagina === 'entregadores' && (
          <>
            <div className="form-secao">
              <Bike size={16} />
              Dados do entregador
            </div>
            {!registro && (
              <Campo titulo="CPF (somente números)" nome="doc_cpf" padrao="[0-9]{11}" />
            )}
            <Campo titulo="Placa da moto" nome="pla_moto" valor={ent?.pla_moto} />
            <Campo
              titulo="Telefone com DDD"
              nome="tel_ent"
              valor={ent?.tel_ent}
              padrao="[+]?[0-9]{10,15}"
            />
            {(!registro || usuario.tp_usr === 'ADMINISTRADOR') && (
              <Campo
                titulo="Comissão da central (%)"
                nome="pct_com"
                tipo="number"
                passo="0.01"
                min="0"
                max="100"
                valor={ent?.pct_com ?? ''}
                obrigatorio={!registro || registro.pct_com !== null}
              />
            )}
          </>
        )}
        {pagina === 'bairros' && (
          <>
            <Campo titulo="Nome do bairro" nome="nom_bai" valor={bai?.nom_bai} />
            {!registro && (
              <>
                <Campo titulo="Cidade" nome="cid_bai" />
                <Campo titulo="UF" nome="uf_bai" padrao="[A-Z]{2}" />
              </>
            )}
            <div className="form-secao">Valores da entrega</div>
            <Selecao
              titulo="Definição da taxa"
              nome="st_sob_consulta"
              valor={String(bai?.st_sob_consulta ?? false)}
            >
              <option value="false">Taxa definida</option>
              <option value="true">Sob consulta</option>
            </Selecao>
            <Campo
              titulo="Taxa cobrada do cliente (R$)"
              nome="vlr_tx_ent"
              tipo="number"
              passo="0.01"
              min="0"
              valor={bai?.vlr_tx_ent ?? '7.00'}
            />
            <Campo
              titulo="Ganho do motoboy (R$)"
              nome="vlr_ganho_ent"
              tipo="number"
              passo="0.01"
              min="0"
              valor={bai?.vlr_ganho_ent ?? '7.00'}
            />
            <p className="aviso">
              Com retorno, a taxa e o ganho são dobrados automaticamente. O ganho do motoboy só vale
              para entregadores sem porcentagem de comissão no cadastro.
            </p>
            <div className="aviso">
              As novas tarifas valem para os próximos pedidos. Valores de pedidos existentes são
              preservados.
            </div>
          </>
        )}
      </Formulario>
    </Modal>
  );
}
