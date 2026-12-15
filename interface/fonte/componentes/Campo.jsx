export function Campo({
  titulo,
  nome,
  valor,
  tipo = 'text',
  obrigatorio = true,
  dica,
  min,
  max,
  padrao,
  passo,
}) {
  return (
    <label className="campo">
      <span>
        {titulo}
        {obrigatorio && <b> *</b>}
      </span>
      <input
        name={nome}
        type={tipo}
        defaultValue={valor}
        required={obrigatorio}
        placeholder={dica}
        min={min}
        max={max}
        step={passo}
        pattern={padrao}
      />
    </label>
  );
}
