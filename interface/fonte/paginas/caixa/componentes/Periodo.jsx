export function Periodo({ valor, mudar }) {
  const campo = (nome, titulo) => (
    <label>
      {titulo}
      <input
        type="date"
        required
        value={valor[nome]}
        onChange={(e) => e.target.value && mudar({ ...valor, [nome]: e.target.value })}
      />
    </label>
  );
  return (
    <>
      {campo('inicio', 'De')}
      {campo('fim', 'Até')}
    </>
  );
}
