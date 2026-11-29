import { memo, useMemo } from "react";

// gerador pseudoaleatório determinístico (o cenário é igual a cada visita)
function semente(s) {
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const HOLOFOTES = [
  { left: "-4%", de: "-28deg", ate: "-8deg", dur: "11s" },
  { left: "12%", de: "-14deg", ate: "8deg", dur: "8s" },
  { left: "30%", de: "10deg", ate: "-6deg", dur: "10s" },
  { left: "52%", de: "-10deg", ate: "8deg", dur: "9s" },
  { left: "70%", de: "6deg", ate: "-14deg", dur: "12s" },
  { left: "86%", de: "26deg", ate: "8deg", dur: "10s" },
];

function Cidade() {
  const { predios, janelas } = useMemo(() => {
    const r = semente(7);
    const predios = [];
    const janelas = [];
    let x = 0;
    while (x < 1000) {
      const w = 34 + r() * 46;
      const h = 70 + r() * 190;
      predios.push({ x, w, h });
      // janelas acesas
      for (let wy = 300 - h + 12; wy < 290; wy += 14) {
        for (let wx = x + 6; wx < x + w - 8; wx += 11) {
          if (r() < 0.42) janelas.push({ x: wx, y: wy, o: 0.35 + r() * 0.65 });
        }
      }
      x += w + 2 + r() * 10;
    }
    return { predios, janelas };
  }, []);

  return (
    <svg className="cidade" viewBox="0 0 1000 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="predio" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1c1238" />
          <stop offset="1" stopColor="#0a0618" />
        </linearGradient>
      </defs>
      {predios.map((p, i) => (
        <rect key={i} x={p.x} y={300 - p.h} width={p.w} height={p.h} fill="url(#predio)" />
      ))}
      {janelas.map((j, i) => (
        <rect key={i} x={j.x} y={j.y} width="5" height="7" fill="#ffe4a0" opacity={j.o} />
      ))}
    </svg>
  );
}

function Plateia() {
  const pessoas = useMemo(() => {
    const r = semente(42);
    const lista = [];
    for (let x = -10; x < 1010; x += 16 + r() * 16) {
      const fila = r() < 0.5 ? 0 : 1;
      lista.push({
        x,
        y: fila ? 132 : 112 + r() * 10,
        cabeca: 9 + r() * 4,
        bracos: r(), // 0-.45 nenhum, .45-.75 um, > .75 dois
        angE: -150 + r() * 40,
        angD: -30 - r() * 40,
      });
    }
    return lista.sort((a, b) => a.y - b.y);
  }, []);

  return (
    <svg className="plateia" viewBox="0 0 1000 180" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <g fill="#05030c">
        {pessoas.map((p, i) => {
          const ombro = p.y + p.cabeca + 6;
          const braco = (ang) => {
            const rad = (ang * Math.PI) / 180;
            const ox = p.x + Math.cos(rad) * 8;
            const ex = ox + Math.cos(rad) * 34;
            const ey = ombro + Math.sin(rad) * 44;
            return <path d={`M${ox} ${ombro} L${ex} ${ey}`} stroke="#05030c" strokeWidth="7" strokeLinecap="round" fill="none" />;
          };
          return (
            <g key={i}>
              <circle cx={p.x} cy={p.y} r={p.cabeca} />
              <path d={`M${p.x - 20} 182 Q${p.x - 20} ${ombro} ${p.x} ${ombro - 2} Q${p.x + 20} ${ombro} ${p.x + 20} 182 Z`} />
              {p.bracos > 0.45 && braco(p.angE)}
              {p.bracos > 0.75 && braco(p.angD)}
            </g>
          );
        })}
      </g>
    </svg>
  );
}

function Cenario() {
  const { brilhos, notas } = useMemo(() => {
    const r = semente(3);
    const cores = ["#ffeaa8", "#f2b82f", "#ffffff", "#a78bfa", "#e04fa0"];
    const brilhos = Array.from({ length: 46 }, () => ({
      left: `${r() * 100}%`,
      top: `${r() * 70}%`,
      tam: 2 + r() * 5,
      cor: cores[Math.floor(r() * cores.length)],
      confete: r() < 0.35,
      dur: `${2 + r() * 4}s`,
      atraso: `${-r() * 6}s`,
    }));
    const simbolos = ["♪", "♫", "♬", "𝄞", "♩"];
    const notas = Array.from({ length: 9 }, (_, i) => ({
      left: `${4 + i * 11 + r() * 5}%`,
      simbolo: simbolos[i % simbolos.length],
      tam: `${22 + r() * 26}px`,
      dur: `${12 + r() * 10}s`,
      atraso: `${-r() * 20}s`,
      deriva: `${(r() - 0.5) * 120}px`,
    }));
    return { brilhos, notas };
  }, []);

  return (
    <div className="cenario" aria-hidden="true">
      <div className="cenario__fundo" />
      {HOLOFOTES.map((h, i) => (
        <div key={i} className="holofote" style={{ left: h.left, "--de": h.de, "--ate": h.ate, animationDuration: h.dur }} />
      ))}
      {brilhos.map((b, i) => (
        <span
          key={i}
          className={`brilho ${b.confete ? "brilho--confete" : ""}`}
          style={{
            left: b.left, top: b.top, width: b.tam, height: b.confete ? b.tam * 1.8 : b.tam, background: b.cor,
            boxShadow: b.confete ? "none" : `0 0 ${b.tam * 2}px ${b.cor}`, "--dur": b.dur, "--atraso": b.atraso,
          }}
        />
      ))}
      <Cidade />
      {notas.map((n, i) => (
        <span key={i} className="nota-flutuante" style={{ left: n.left, "--tam": n.tam, "--dur": n.dur, "--atraso": n.atraso, "--deriva": n.deriva }}>
          {n.simbolo}
        </span>
      ))}
      <Plateia />
    </div>
  );
}

export default memo(Cenario);
