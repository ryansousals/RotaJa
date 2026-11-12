import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
export function Modal({ titulo, subtitulo, fechar, children, largo = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => {
      d.close();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={`modal ${largo ? 'modal-largo' : ''}`}
      onCancel={(e) => {
        e.preventDefault();
        fechar();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) fechar();
      }}
    >
      <div className="modal-cab">
        <div>
          <h2>{titulo}</h2>
          {subtitulo && <p>{subtitulo}</p>}
        </div>
        <button className="icone" aria-label="Fechar" onClick={fechar}>
          <X size={20} />
        </button>
      </div>
      <div className="modal-corpo">{children}</div>
    </dialog>
  );
}
