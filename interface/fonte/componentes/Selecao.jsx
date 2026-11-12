export function Selecao({ titulo, nome, children, valor, obrigatorio = true, mudar }) {
  return (
    <label className="campo">
      <span>
        {titulo}
        {obrigatorio && <b> *</b>}
      </span>
      <select
        name={nome}
        defaultValue={valor ?? ''}
        required={obrigatorio}
        onChange={(e) => mudar?.(e.target.value)}
      >
        {children}
      </select>
    </label>
  );
}
