// Detecção de frequência fundamental (nota cantada) com o algoritmo YIN.
// Recebe um trecho de áudio do microfone (Float32Array) e devolve
// { freq, clareza } ou null quando não há voz/nota clara.

const FREQ_MIN = 70; // ~ C#2, voz masculina grave
const FREQ_MAX = 1100; // ~ C#6, voz feminina aguda

export function rms(buf) {
  let s = 0;
  for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
  return Math.sqrt(s / buf.length);
}

// Filtro de faixa da voz (passa-altas 80 Hz + passa-baixas 1200 Hz, biquads
// Butterworth). Tira ronco/vento embaixo e chiado, pratos e sopro em cima,
// o que deixa a detecção da nota bem mais estável com ruído.
function biquad(tipo, f, sr) {
  const w = (2 * Math.PI * f) / sr, c = Math.cos(w), al = Math.sin(w) / Math.SQRT2;
  const a0 = 1 + al;
  const b0 = tipo === "pb" ? (1 - c) / 2 : (1 + c) / 2;
  const b1 = tipo === "pb" ? 1 - c : -(1 + c);
  return { b0: b0 / a0, b1: b1 / a0, b2: b0 / a0, a1: (-2 * c) / a0, a2: (1 - al) / a0 };
}
const filtros = new Map();
export function filtrarVoz(buf, sr) {
  if (!filtros.has(sr)) filtros.set(sr, [biquad("pa", 80, sr), biquad("pb", 1200, sr), biquad("pb", 1200, sr)]);
  let x = buf;
  for (const k of filtros.get(sr)) {
    const y = new Float32Array(x.length);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < x.length; i++) {
      const v = k.b0 * x[i] + k.b1 * x1 + k.b2 * x2 - k.a1 * y1 - k.a2 * y2;
      x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
    }
    x = y;
  }
  return x.subarray(256); // descarta o transitório do começo do filtro
}

export function detectarFrequencia(buf, sampleRate, limiar = 0.2) {
  const tauMin = Math.floor(sampleRate / FREQ_MAX);
  const tauMax = Math.min(Math.floor(sampleRate / FREQ_MIN), Math.floor(buf.length / 2));
  const W = buf.length - tauMax;
  if (W < 64) return null;

  // função de diferença
  const d = new Float32Array(tauMax + 1);
  for (let tau = 1; tau <= tauMax; tau++) {
    let soma = 0;
    for (let i = 0; i < W; i++) {
      const delta = buf[i] - buf[i + tau];
      soma += delta * delta;
    }
    d[tau] = soma;
  }

  // diferença normalizada cumulativa (CMNDF)
  const cmnd = new Float32Array(tauMax + 1);
  cmnd[0] = 1;
  let acumulado = 0;
  for (let tau = 1; tau <= tauMax; tau++) {
    acumulado += d[tau];
    cmnd[tau] = acumulado > 0 ? (d[tau] * tau) / acumulado : 1;
  }

  // primeiro mínimo abaixo do limiar
  let tau = -1;
  for (let t = tauMin; t <= tauMax; t++) {
    if (cmnd[t] < limiar) {
      while (t + 1 <= tauMax && cmnd[t + 1] < cmnd[t]) t++;
      tau = t;
      break;
    }
  }
  // plano B: sem mínimo abaixo do limiar, usa o menor valor se ainda for razoável
  if (tau === -1) {
    let menor = Infinity;
    for (let t = tauMin; t <= tauMax; t++) if (cmnd[t] < menor) { menor = cmnd[t]; tau = t; }
    if (menor > 0.4) return null;
  }

  // interpolação parabólica para precisão sub-amostra
  let tauFino = tau;
  if (tau > 1 && tau < tauMax) {
    const a = cmnd[tau - 1], b = cmnd[tau], c = cmnd[tau + 1];
    const den = a + c - 2 * b;
    if (den !== 0) tauFino = tau + (a - c) / (2 * den);
  }

  const freq = sampleRate / tauFino;
  if (freq < FREQ_MIN || freq > FREQ_MAX) return null;
  return { freq, clareza: 1 - cmnd[tau] };
}

const NOMES = ["Dó", "Dó#", "Ré", "Ré#", "Mi", "Fá", "Fá#", "Sol", "Sol#", "Lá", "Lá#", "Si"];

// MIDI contínuo (69 = Lá 440 Hz)
export function freqParaMidi(freq) {
  return 69 + 12 * Math.log2(freq / 440);
}

export function nomeDaNota(midi) {
  const n = Math.round(midi);
  return `${NOMES[((n % 12) + 12) % 12]}${Math.floor(n / 12) - 1}`;
}
