import { ShieldCheck } from 'lucide-react';
export function Rodape({}) {
  return (
    <footer className="rodape">
      <span>RotaJá · Gestão de entregas</span>
      <span>
        <ShieldCheck size={13} /> Ambiente local · v0.2.0
      </span>
    </footer>
  );
}
