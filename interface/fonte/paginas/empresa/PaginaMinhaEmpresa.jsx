export function MinhaEmpresa({ usuario }) {
  const e = usuario.empresa;
  return (
    <>
      <div className="pagina-titulo">
        <div>
          <span className="sobretitulo">CADASTRO E ACESSO</span>
          <h1>Minha empresa</h1>
          <p>Dados usados nas coletas e entregas da sua loja.</p>
        </div>
      </div>
      <section className="cartao portal-conferencia">
        <h2>{e?.nom_fan ?? 'Cadastro pendente'}</h2>
        <dl>
          {[
            ['Razão social', e?.raz_soc],
            ['CPF / CNPJ', e?.doc_emp],
            [
              'Endereço',
              e ? `${e.log_emp}, ${e.num_emp}${e.cmp_emp ? ' · ' + e.cmp_emp : ''}` : '—',
            ],
            ['Bairro / cidade', e ? `${e.bai_emp} · ${e.cid_emp} / ${e.uf_emp}` : '—'],
            ['Contato', e?.tel_emp],
            ['Responsável', usuario.nom_usr],
            ['E-mail de acesso', usuario.eml_usr],
          ].map(([t, v]) => (
            <div className="portal-cadastro" key={t}>
              <dt>{t}</dt>
              <dd>{v ?? '—'}</dd>
            </div>
          ))}
        </dl>
        <div className="aviso">
          Cadastro e acesso são gerenciados pela administração. Solicite à central alterações de
          endereço, contato ou recuperação de acesso.
        </div>
      </section>
    </>
  );
}
