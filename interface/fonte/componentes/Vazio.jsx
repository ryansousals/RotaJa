import { PackageSearch } from 'lucide-react';
export function Vazio({
  titulo = 'Nenhum registro por aqui',
  texto = 'Os novos registros aparecerão nesta lista.',
  children,
}) {
  return (
    <div className="vazio">
      <PackageSearch size={36} />
      <h3>{titulo}</h3>
      <p>{texto}</p>
      {children}
    </div>
  );
}
