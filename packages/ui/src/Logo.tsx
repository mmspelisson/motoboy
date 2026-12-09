interface MarkProps {
  size?: number;
  radius?: number;
}

/** Símbolo da Entrega Express: moto estilizada sobre o amarelo do colete. */
export function BrandMark({ size = 36, radius = 10 }: MarkProps) {
  const icon = Math.round(size * 0.6);
  return (
    <span className="ee-mark" style={{ width: size, height: size, borderRadius: radius }} aria-hidden="true">
      <svg width={icon} height={icon} viewBox="0 0 26 26">
        <path d="M3 15h7l3-6h5l3 6" fill="none" stroke="#16181D" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="6" cy="19" r="3.2" fill="none" stroke="#16181D" strokeWidth="2.6" />
        <circle cx="20" cy="19" r="3.2" fill="none" stroke="#16181D" strokeWidth="2.6" />
      </svg>
    </span>
  );
}

export function Logo({ subtitle, size = 36 }: { subtitle?: string; size?: number }) {
  return (
    <span className="ee-logo">
      <BrandMark size={size} />
      <span>
        <b className="ee-logo-name">Entrega Express</b>
        {subtitle && <small className="ee-logo-sub">{subtitle}</small>}
      </span>
    </span>
  );
}
