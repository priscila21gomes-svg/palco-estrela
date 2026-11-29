// Estrela dourada com microfone
export function EstrelaMic({ tamanho = 44 }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="ouro-logo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFEAA8" />
          <stop offset=".5" stopColor="#F2B82F" />
          <stop offset="1" stopColor="#B9790F" />
        </linearGradient>
      </defs>
      <path
        d="M32 3l8.5 18.2 19.9 2.3-14.8 13.6 4 19.7L32 46.9 14.4 56.8l4-19.7L3.6 23.5l19.9-2.3z"
        fill="#1A1033" stroke="url(#ouro-logo)" strokeWidth="3.5" strokeLinejoin="round"
      />
      <rect x="27" y="16" width="10" height="17" rx="5" fill="url(#ouro-logo)" />
      <path d="M29 20h6M29 24h6M29 28h6" stroke="#5a3a05" strokeWidth="1" />
      <path d="M23 28a9 9 0 0 0 18 0M32 37v6M27 43h10" stroke="url(#ouro-logo)" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </svg>
  );
}

// Estrela grande para o resultado
export function EstrelaGrande() {
  return (
    <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">
      <defs>
        <linearGradient id="ouro-grande" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF3C8" />
          <stop offset=".45" stopColor="#F2B82F" />
          <stop offset="1" stopColor="#A8690A" />
        </linearGradient>
      </defs>
      <path
        d="M32 2.5l9 19.3 21.1 2.4-15.7 14.5 4.3 20.9L32 49.1 13.3 59.6l4.3-20.9L1.9 24.2 23 21.8z"
        fill="url(#ouro-grande)" stroke="#FFF3C8" strokeWidth="1" strokeLinejoin="round"
      />
    </svg>
  );
}

export function Equalizador() {
  return (
    <span className="equalizador" aria-hidden="true">
      <span /><span /><span /><span />
    </span>
  );
}
