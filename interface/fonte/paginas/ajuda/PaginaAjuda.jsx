export function PaginaAjuda() {
  return (
    <>
      <div className="pagina-titulo">
        <div>
          <span className="sobretitulo">SUPORTE À OPERAÇÃO</span>
          <h1>Como funciona o RotaJá</h1>
          <p>Um fluxo simples para cada etapa da entrega.</p>
        </div>
      </div>
      <div className="ajuda-grid">
        {[
          [
            '01',
            'Cadastre sua rede',
            'Na operação, cadastre empresas, entregadores e bairros. A loja e o entregador recebem acessos individuais definidos no cadastro.',
          ],
          [
            '02',
            'Abra uma chamada',
            'Entre com o acesso da loja, escolha um bairro permitido e informe destinatário, endereço, retorno e cobrança.',
          ],
          [
            '03',
            'Despache e acompanhe',
            'Selecione o entregador na tabela. Ele aceita a corrida e avança pela coleta, entrega e retorno, quando houver.',
          ],
          [
            '04',
            'Confira o financeiro',
            'Filtre o período, gere o fechamento e confira o comprovante antes da quitação. Saldo negativo indica crédito do entregador.',
          ],
        ].map(([n, t, d]) => (
          <article className="cartao ajuda-card" key={n}>
            <span>{n}</span>
            <h2>{t}</h2>
            <p>{d}</p>
          </article>
        ))}
      </div>
      <div className="aviso">
        O compartilhamento de localização no navegador funciona enquanto a página estiver aberta e
        depende da sua permissão. Para rastreamento contínuo em segundo plano, utilize a integração
        Expo disponível no projeto.
      </div>
    </>
  );
}
