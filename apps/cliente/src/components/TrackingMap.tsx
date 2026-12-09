import { formatTime } from '@ee/shared';
import { useEffect, useRef, useState } from 'react';

const ROUTE = 'M60 220V150H170V105H225V60H280';

/**
 * Ilustração do trajeto com a posição aproximada pela etapa.
 * Quando confirmarmos que o Foody envia a localização do motoboy, troque por um mapa real
 * (ex.: MapLibre/Leaflet) recebendo as coordenadas pelo mesmo stream do pedido.
 */
export function TrackingMap({ step, delivered, deliveredAt }: { step: number; delivered: boolean; deliveredAt?: string }) {
  const pathRef = useRef<SVGPathElement>(null);
  const [len, setLen] = useState(0);
  const progress = delivered ? 1 : step >= 2 ? 0.55 : 0;
  const [pt, setPt] = useState({ x: 20, y: 230 });

  useEffect(() => {
    const p = pathRef.current;
    if (!p) return;
    const L = p.getTotalLength();
    setLen(L);
    const at = p.getPointAtLength(progress * L);
    setPt(step === 0 && !delivered ? { x: at.x - 40, y: at.y + 10 } : { x: at.x, y: at.y });
  }, [progress, step, delivered]);

  const eta = delivered ? 'Entregue' : step === 0 ? '–' : step === 1 ? 'Indo coletar' : 'Em rota';
  const lbl = delivered ? (deliveredAt ? `às ${formatTime(deliveredAt)}` : '') : step === 0 ? 'Procurando motoboy' : 'posição aproximada';

  return (
    <div className="map">
      <svg viewBox="0 0 360 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <g className="streets" fill="none">
          <path strokeWidth="10" d="M-10 60H380M-10 150H380M-10 220H380M60 -10V260M170 -10V260M280 -10V260" />
          <path strokeWidth="5" opacity=".7" d="M-10 105H380M115 -10V260M225 -10V260M330 -10V260" />
        </g>
        <path ref={pathRef} d={ROUTE} fill="none" className="route-todo" strokeWidth="4" strokeDasharray="2 7" strokeLinecap="round" />
        <path d={ROUTE} fill="none" className="route-done" strokeWidth="5" strokeLinecap="round" style={{ strokeDasharray: len, strokeDashoffset: len * (1 - progress) }} />
        <g transform="translate(60 220)"><circle r="11" className="pin-a" /><text y="4" textAnchor="middle" fontSize="11" fontWeight="800" className="pin-a-t">A</text></g>
        <g transform="translate(280 60)"><circle r="11" fill="#E2462F" /><text y="4" textAnchor="middle" fontSize="11" fontWeight="800" fill="#fff">B</text></g>
        <g className="moto" style={{ transform: `translate(${pt.x}px, ${pt.y}px)` }}>
          <circle r="13" fill="#FFC21A" stroke="#16181D" strokeWidth="2.5" />
          <path d="M-6 2h4l2-4h3l2 4" fill="none" stroke="#16181D" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </svg>
      <div className="eta" role="status">
        <b>{eta}</b>
        <br />
        <span>{lbl}</span>
      </div>
    </div>
  );
}
