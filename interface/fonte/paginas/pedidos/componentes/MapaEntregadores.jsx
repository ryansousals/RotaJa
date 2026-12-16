import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Maximize2, Minimize2 } from 'lucide-react';
import { api } from '../../../servicos/cliente-api.js';

const FLORIANO = [-6.767, -43.022];
const VALIDADE = 120000; // A posição expira em 2 minutos, como no servidor.

// Um ponto por entregador: se ele tem várias corridas, vale a posição mais nova.
function porEntregador(posicoes) {
  const limite = Date.now() - VALIDADE,
    pontos = new Map();
  for (const p of posicoes) {
    const hora = Date.parse(p.dt),
      atual = pontos.get(p.id_ent);
    if (hora >= limite && (!atual || hora > Date.parse(atual.dt))) pontos.set(p.id_ent, p);
  }
  return [...pontos.values()];
}

function icone(nome) {
  const ponto = document.createElement('div');
  ponto.append(
    document.createElement('i'),
    Object.assign(document.createElement('span'), { textContent: nome }),
  );
  return L.divIcon({ html: ponto, className: 'marcador', iconSize: [0, 0] });
}

export default function MapaEntregadores({ socket, revisao, abrirPedido }) {
  const caixa = useRef(null),
    mapa = useRef(null),
    camada = useRef(null),
    enquadrado = useRef(''),
    conhecidas = useRef(new Set());
  const [posicoes, definirPosicoes] = useState([]),
    [expandido, definirExpandido] = useState(false),
    [erro, definirErro] = useState(false);
  useEffect(() => {
    const m = L.map(caixa.current, { scrollWheelZoom: false }).setView(FLORIANO, 14);
    m.attributionControl.setPrefix(false);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
      // O OpenStreetMap recusa pedidos que não informam o site de origem.
      referrerPolicy: 'strict-origin-when-cross-origin',
    }).addTo(m);
    camada.current = L.layerGroup().addTo(m);
    mapa.current = m;
    const observador = new ResizeObserver(() => m.invalidateSize());
    observador.observe(caixa.current);
    return () => {
      observador.disconnect();
      m.remove();
    };
  }, []);
  useEffect(() => {
    let ativo = true;
    const carregar = () =>
      api('/gps')
        .then((r) => {
          if (!ativo) return;
          conhecidas.current = new Set(r.map((p) => p.id_ped));
          definirPosicoes(r);
          definirErro(false);
        })
        .catch(() => {
          if (ativo) definirErro(true);
        });
    carregar();
    const t = setInterval(carregar, 30000);
    const receber = (d) => {
      // Corrida que ainda não estava no mapa: busca também o nome do entregador.
      if (!conhecidas.current.has(d.id_ped)) return void carregar();
      definirPosicoes((atuais) => atuais.map((p) => (p.id_ped === d.id_ped ? { ...p, ...d } : p)));
    };
    socket?.on('gps:posicao', receber);
    return () => {
      ativo = false;
      clearInterval(t);
      socket?.off('gps:posicao', receber);
    };
  }, [socket, revisao]);
  const pontos = porEntregador(posicoes);
  useEffect(() => {
    camada.current.clearLayers();
    for (const p of pontos)
      L.marker([p.lat, p.lng], { icon: icone(p.nome), title: `${p.nome} · pedido ${p.num_ped}` })
        .on('click', () => abrirPedido(p.id_ped))
        .addTo(camada.current);
    // Só reenquadra quando muda quem está no mapa, para não tirar a visão de quem está olhando.
    const quem = pontos
      .map((p) => p.id_ent)
      .sort()
      .join();
    if (quem && quem !== enquadrado.current)
      mapa.current.fitBounds(
        pontos.map((p) => [p.lat, p.lng]),
        { padding: [50, 50], maxZoom: 15 },
      );
    enquadrado.current = quem;
  });
  const aviso = erro
    ? 'Não foi possível carregar as posições.'
    : !pontos.length && 'Nenhum entregador com localização ativa agora.';
  return (
    <section className={'cartao mapa-entregadores' + (expandido ? ' expandido' : '')}>
      <div className="secao-cab">
        <h2>
          Entregadores no mapa
          <span className="contador">{pontos.length}</span>
        </h2>
        <button
          className="btn compacto"
          aria-expanded={expandido}
          onClick={() => definirExpandido((v) => !v)}
        >
          {expandido ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          {expandido ? 'Recolher mapa' : 'Expandir mapa'}
        </button>
      </div>
      <div className="mapa-area">
        <div ref={caixa} role="region" aria-label="Mapa dos entregadores" />
        {aviso && <p>{aviso}</p>}
      </div>
    </section>
  );
}
