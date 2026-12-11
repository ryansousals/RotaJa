// Linha de números-resumo no topo das páginas. itens: [[titulo, valor, nota?], ...]
export function Metricas({ itens }) {
  return (
    <div className="metricas">
      {itens.map(([titulo, valor, nota]) => (
        <article className="metrica" key={titulo}>
          <span>{titulo}</span>
          <strong>{valor ?? '—'}</strong>
          {nota && <small>{nota}</small>}
        </article>
      ))}
    </div>
  );
}
