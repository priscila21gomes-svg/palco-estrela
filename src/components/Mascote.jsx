// Lumi, a estrelinha mascote do Palco Estrela.
// humor: feliz | arrasou | zoando | chocada | torcendo | ouvindo

const OURO = (
  <linearGradient id="lumi-ouro" x1="0" y1="0" x2="0.3" y2="1">
    <stop offset="0" stopColor="#FFF1B8" />
    <stop offset=".45" stopColor="#F7C844" />
    <stop offset="1" stopColor="#D98E12" />
  </linearGradient>
);

function Olhos({ humor }) {
  if (humor === "arrasou") {
    // olhos de estrela
    const estrela = (cx) => (
      <path
        transform={`translate(${cx} 92)`}
        d="M0 -11 L3.2 -3.5 L11 -3.4 L4.8 1.6 L7 9.5 L0 5 L-7 9.5 L-4.8 1.6 L-11 -3.4 L-3.2 -3.5 Z"
        fill="#5B2A86"
      />
    );
    return <>{estrela(78)}{estrela(122)}</>;
  }
  if (humor === "zoando") {
    // olhar de canto + sobrancelha levantada
    return (
      <>
        <path d="M64 78 Q78 70 92 76" stroke="#3A1D0A" strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M110 82 Q122 80 134 84" stroke="#3A1D0A" strokeWidth="4" fill="none" strokeLinecap="round" />
        <ellipse cx="78" cy="94" rx="11" ry="9" fill="#fff" />
        <ellipse cx="122" cy="95" rx="11" ry="7" fill="#fff" />
        <circle cx="84" cy="95" r="5" fill="#2B1608" />
        <circle cx="128" cy="96" r="4.5" fill="#2B1608" />
        <path d="M111 90 Q122 87 133 90" stroke="#D98E12" strokeWidth="3" fill="none" />
      </>
    );
  }
  if (humor === "chocada") {
    return (
      <>
        <ellipse cx="78" cy="92" rx="13" ry="15" fill="#fff" />
        <ellipse cx="122" cy="92" rx="13" ry="15" fill="#fff" />
        <circle cx="78" cy="94" r="4" fill="#2B1608" />
        <circle cx="122" cy="94" r="4" fill="#2B1608" />
        {/* gota de suor */}
        <path d="M146 70 Q152 82 146 86 Q140 82 146 70 Z" fill="#9BD7FF" />
      </>
    );
  }
  if (humor === "torcendo") {
    // piscadinha
    return (
      <>
        <ellipse cx="78" cy="92" rx="11" ry="13" fill="#fff" />
        <circle cx="80" cy="94" r="6.5" fill="#2B1608" />
        <circle cx="82.5" cy="90.5" r="2.4" fill="#fff" />
        <path d="M110 94 Q122 84 134 94" stroke="#2B1608" strokeWidth="4.5" fill="none" strokeLinecap="round" />
      </>
    );
  }
  if (humor === "ouvindo") {
    return (
      <>
        <path d="M66 94 Q78 84 90 94" stroke="#2B1608" strokeWidth="4.5" fill="none" strokeLinecap="round" />
        <path d="M110 94 Q122 84 134 94" stroke="#2B1608" strokeWidth="4.5" fill="none" strokeLinecap="round" />
      </>
    );
  }
  return (
    <>
      <ellipse cx="78" cy="92" rx="11" ry="13" fill="#fff" />
      <ellipse cx="122" cy="92" rx="11" ry="13" fill="#fff" />
      <circle cx="80" cy="94" r="6.5" fill="#2B1608" />
      <circle cx="124" cy="94" r="6.5" fill="#2B1608" />
      <circle cx="82.5" cy="90.5" r="2.4" fill="#fff" />
      <circle cx="126.5" cy="90.5" r="2.4" fill="#fff" />
    </>
  );
}

function Boca({ humor }) {
  if (humor === "arrasou")
    return (
      <>
        <path d="M80 112 Q100 140 120 112 Z" fill="#7A1E3A" />
        <path d="M88 124 Q100 132 112 124 Q100 120 88 124 Z" fill="#FF7A9A" />
      </>
    );
  if (humor === "zoando") return <path d="M86 120 Q102 126 116 114" stroke="#5A2A0A" strokeWidth="4.5" fill="none" strokeLinecap="round" />;
  if (humor === "chocada") return <ellipse cx="100" cy="122" rx="8" ry="10" fill="#7A1E3A" />;
  if (humor === "ouvindo") return <ellipse cx="100" cy="118" rx="7" ry="5" fill="#7A1E3A" />;
  return <path d="M84 112 Q100 130 116 112" stroke="#5A2A0A" strokeWidth="4.5" fill="#7A1E3A" strokeLinecap="round" />;
}

export default function Mascote({ humor = "feliz", tamanho = 120, animar = true, className = "" }) {
  return (
    <svg
      className={`mascote ${animar ? `mascote--${humor}` : ""} ${className}`}
      width={tamanho}
      height={tamanho}
      viewBox="0 0 200 200"
      role="img"
      aria-label="Lumi, a estrelinha mascote"
    >
      <defs>{OURO}</defs>
      {/* brilhos em volta */}
      {(humor === "arrasou" || humor === "feliz") && (
        <g fill="#FFE9A8">
          <path d="M22 40 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3z" />
          <path d="M176 30 l2.5 6 l6 2.5 l-6 2.5 l-2.5 6 l-2.5 -6 l-6 -2.5 l6 -2.5z" />
          <path d="M182 150 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2z" />
        </g>
      )}
      {humor === "zoando" && <text x="150" y="58" fontSize="22" fontWeight="700" fill="#FFE9A8" fontFamily="Poppins, sans-serif">kkk</text>}
      {/* corpo: estrela gordinha de pontas arredondadas */}
      <path
        d="M100 14 L124 66 L182 72 L138 110 L151 168 L100 138 L49 168 L62 110 L18 72 L76 66 Z"
        fill="url(#lumi-ouro)"
        stroke="url(#lumi-ouro)"
        strokeWidth="22"
        strokeLinejoin="round"
      />
      <path d="M100 14 L124 66 L182 72 L138 110 L151 168 L100 138 L49 168 L62 110 L18 72 L76 66 Z" fill="none" stroke="#B9790F" strokeWidth="2" strokeLinejoin="round" opacity=".35" transform="translate(0 2)" />
      {/* bochechas */}
      <ellipse cx="62" cy="112" rx="10" ry="6" fill="#FF8FA8" opacity=".7" />
      <ellipse cx="138" cy="112" rx="10" ry="6" fill="#FF8FA8" opacity=".7" />
      <Olhos humor={humor} />
      <Boca humor={humor} />
      {/* microfone na mãozinha */}
      <g transform="translate(150 118) rotate(18)">
        <rect x="-5" y="10" width="10" height="34" rx="4" fill="#2B1B4A" />
        <circle cx="0" cy="4" r="13" fill="#3B2A63" />
        <circle cx="0" cy="4" r="13" fill="none" stroke="#F7C844" strokeWidth="3" />
        <path d="M-9 0 H9 M-10 5 H10 M-9 10 H9" stroke="#6E5AA6" strokeWidth="1.6" />
      </g>
      <circle cx="150" cy="150" r="10" fill="url(#lumi-ouro)" />
      {humor === "chocada" && <circle cx="50" cy="150" r="10" fill="url(#lumi-ouro)" />}
    </svg>
  );
}

export function Balao({ children, lado = "esquerda" }) {
  return <div className={`balao balao--${lado}`}>{children}</div>;
}
