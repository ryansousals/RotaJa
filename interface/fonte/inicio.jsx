import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Aplicacao } from './aplicacao/Aplicacao.jsx';
import './estilos.css';
import './paineis-claros.css';
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Aplicacao />
  </StrictMode>,
);
