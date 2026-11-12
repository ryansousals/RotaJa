import { LoaderCircle } from 'lucide-react';
export function Formulario({
  children,
  enviar,
  ocupado,
  impedido = false,
  erro,
  rotulo = 'Salvar cadastro',
}) {
  async function enviarFormulario(e) {
    e.preventDefault();
    await enviar(Object.fromEntries(new FormData(e.currentTarget)));
  }
  return (
    <form onSubmit={enviarFormulario}>
      <div className="form-grid">{children}</div>
      {erro && (
        <p className="aviso erro" role="alert">
          {erro}
        </p>
      )}
      <div className="form-rodape">
        <span>Os campos com * são obrigatórios.</span>
        <button className="btn primario" disabled={ocupado || impedido}>
          {ocupado ? <LoaderCircle className="girar" size={16} /> : null}
          {ocupado ? 'Salvando…' : rotulo}
        </button>
      </div>
    </form>
  );
}
