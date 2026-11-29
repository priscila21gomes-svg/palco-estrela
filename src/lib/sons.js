// Efeitos da plateia, sintetizados na hora com Web Audio (sem arquivos de áudio):
// palmas, "uhuuu!", assobios, vaias e grilos.
//
// As funções de síntese recebem (ctx, destino, inicio) para também poderem ser
// renderizadas offline nos testes.

const SOM_KEY = "palco-estrela:som";
let ctx = null;
let mestre = null;
let compressor = null;
const ruidos = new WeakMap();

const aleatorio = (a, b) => a + Math.random() * (b - a);

export function somLigado() {
  try { return localStorage.getItem(SOM_KEY) !== "off"; } catch (e) { return true; }
}
export function definirSom(ligado) {
  try { localStorage.setItem(SOM_KEY, ligado ? "on" : "off"); } catch (e) { /* ok */ }
  if (!ligado) pararTudo();
}

function contexto() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.ratio.value = 4;
    compressor.connect(ctx.destination);
    mestre = ctx.createGain();
    mestre.gain.value = 0.9;
    mestre.connect(compressor);
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

// navegadores só liberam áudio depois de um toque/tecla: destrava no primeiro gesto
if (typeof window !== "undefined") {
  const destravar = () => {
    contexto();
    window.removeEventListener("pointerdown", destravar);
    window.removeEventListener("keydown", destravar);
  };
  window.addEventListener("pointerdown", destravar);
  window.addEventListener("keydown", destravar);
}

function pararTudo() {
  if (!ctx || !mestre) return;
  const antigo = mestre;
  const agora = ctx.currentTime;
  antigo.gain.cancelScheduledValues(agora);
  antigo.gain.setValueAtTime(antigo.gain.value, agora);
  antigo.gain.linearRampToValueAtTime(0, agora + 0.25);
  setTimeout(() => antigo.disconnect(), 400);
  mestre = ctx.createGain();
  mestre.gain.value = 0.9;
  mestre.connect(compressor);
}

function bufferRuido(c) {
  if (!ruidos.has(c)) {
    const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    ruidos.set(c, b);
  }
  return ruidos.get(c);
}

function panear(c, destino, pan) {
  if (!c.createStereoPanner) return destino;
  const p = c.createStereoPanner();
  p.pan.value = pan;
  p.connect(destino);
  return p;
}

// ---------------- palmas ----------------

function palma(c, destino, t, volume, pan) {
  const fonte = c.createBufferSource();
  fonte.buffer = bufferRuido(c);
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = aleatorio(900, 2400);
  bp.Q.value = aleatorio(0.7, 1.6);
  const g = c.createGain();
  const dur = aleatorio(0.03, 0.08);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(volume, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  fonte.connect(bp).connect(g).connect(panear(c, destino, pan));
  fonte.start(t, Math.random() * 1.5, dur + 0.02);
}

export function sintetizarAplausos(c, destino, inicio, duracao, intensidade) {
  const pessoas = Math.round(5 + 34 * intensidade);
  const sobe = 0.35, desce = Math.min(1.6, duracao * 0.45);
  const envelope = (t) => {
    const x = t - inicio;
    if (x < sobe) return x / sobe;
    if (x > duracao - desce) return Math.max(0, (duracao - x) / desce);
    return 1;
  };
  for (let p = 0; p < pessoas; p++) {
    const ritmo = aleatorio(3.2, 5.6); // palmas por segundo
    const pan = aleatorio(-0.9, 0.9);
    const vol = aleatorio(0.3, 0.65) * (0.6 + 0.4 * intensidade);
    // cada pessoa começa e para num momento um pouco diferente
    let t = inicio + aleatorio(0, 0.4);
    const fim = inicio + duracao - aleatorio(0, desce * 0.8);
    while (t < fim) {
      palma(c, destino, t, vol * envelope(t), pan);
      t += (1 / ritmo) * aleatorio(0.85, 1.15);
    }
  }
  // "massa" de fundo da plateia
  const fonte = c.createBufferSource();
  fonte.buffer = bufferRuido(c);
  fonte.loop = true;
  const lp = c.createBiquadFilter();
  lp.type = "bandpass";
  lp.frequency.value = 1400;
  lp.Q.value = 0.5;
  const g = c.createGain();
  const nivel = 0.09 * intensidade;
  g.gain.setValueAtTime(0, inicio);
  g.gain.linearRampToValueAtTime(nivel, inicio + sobe);
  g.gain.setValueAtTime(nivel, inicio + duracao - desce);
  g.gain.linearRampToValueAtTime(0, inicio + duracao);
  fonte.connect(lp).connect(g).connect(destino);
  fonte.start(inicio);
  fonte.stop(inicio + duracao + 0.1);
}

// ---------------- vozes da plateia ----------------

function voz(c, destino, t, { f0, f1, f2 = f1, dur, volume, formantes, pan, vibrato = 5 }) {
  const saida = c.createGain();
  saida.gain.setValueAtTime(0, t);
  saida.gain.linearRampToValueAtTime(volume, t + Math.min(0.25, dur * 0.25));
  saida.gain.setValueAtTime(volume, t + dur * 0.7);
  saida.gain.linearRampToValueAtTime(0, t + dur);
  const dest = panear(c, destino, pan);
  saida.connect(dest);

  const osc = c.createOscillator();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(f0, t);
  osc.frequency.linearRampToValueAtTime(f1, t + dur * 0.35);
  osc.frequency.linearRampToValueAtTime(f2, t + dur);
  const lfo = c.createOscillator();
  lfo.frequency.value = vibrato * aleatorio(0.85, 1.15);
  const lfoG = c.createGain();
  lfoG.gain.value = f1 * 0.015;
  lfo.connect(lfoG).connect(osc.frequency);

  for (const [freq, q, g] of formantes) {
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = freq;
    bp.Q.value = q;
    const gg = c.createGain();
    gg.gain.value = g;
    osc.connect(bp).connect(gg).connect(saida);
  }
  osc.start(t);
  lfo.start(t);
  osc.stop(t + dur + 0.05);
  lfo.stop(t + dur + 0.05);
}

// "uhuuu!" (sobe e desce, vogal "u" → "u")
export function sintetizarGritos(c, destino, inicio, quantos) {
  for (let i = 0; i < quantos; i++) {
    const f = aleatorio(260, 420);
    voz(c, destino, inicio + aleatorio(0, 1.6), {
      f0: f, f1: f * 1.9, f2: f * 1.3, dur: aleatorio(0.7, 1.1), volume: 0.5,
      formantes: [[380, 6, 1], [900, 8, 0.45], [2600, 10, 0.15]], pan: aleatorio(-0.8, 0.8), vibrato: 6,
    });
  }
}

export function sintetizarAssobios(c, destino, inicio, quantos) {
  for (let i = 0; i < quantos; i++) {
    const t = inicio + aleatorio(0.2, 2);
    const osc = c.createOscillator();
    osc.type = "sine";
    const f = aleatorio(1900, 2500);
    osc.frequency.setValueAtTime(f, t);
    osc.frequency.exponentialRampToValueAtTime(f * 1.45, t + 0.18);
    osc.frequency.setValueAtTime(f * 1.45, t + 0.3);
    osc.frequency.exponentialRampToValueAtTime(f * 0.95, t + 0.75);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.12, t + 0.04);
    g.gain.setValueAtTime(0.12, t + 0.6);
    g.gain.linearRampToValueAtTime(0, t + 0.8);
    osc.connect(g).connect(panear(c, destino, aleatorio(-0.6, 0.6)));
    osc.start(t);
    osc.stop(t + 0.85);
  }
}

// "buuuu" grave e arrastado, várias pessoas
export function sintetizarVaia(c, destino, inicio, duracao, intensidade) {
  const pessoas = Math.round(5 + 9 * intensidade);
  for (let i = 0; i < pessoas; i++) {
    const f = aleatorio(95, 190);
    const atraso = aleatorio(0, 0.5);
    voz(c, destino, inicio + atraso, {
      f0: f * 1.06, f1: f, f2: f * 0.9, dur: duracao - atraso - aleatorio(0, 0.4), volume: aleatorio(0.25, 0.4),
      formantes: [[320, 5, 1], [750, 7, 0.3]], pan: aleatorio(-0.85, 0.85), vibrato: aleatorio(4, 6),
    });
  }
}

// cri-cri… (silêncio constrangedor)
export function sintetizarGrilos(c, destino, inicio, duracao) {
  for (const [pan, freq, periodo] of [[-0.6, 4400, 0.9], [0.55, 4900, 1.15]]) {
    for (let t = inicio + aleatorio(0, 0.3); t < inicio + duracao; t += periodo) {
      for (let k = 0; k < 3; k++) {
        const tt = t + k * 0.045;
        const osc = c.createOscillator();
        osc.frequency.value = freq;
        const g = c.createGain();
        g.gain.setValueAtTime(0, tt);
        g.gain.linearRampToValueAtTime(0.14, tt + 0.006);
        g.gain.exponentialRampToValueAtTime(0.001, tt + 0.035);
        osc.connect(g).connect(panear(c, destino, pan));
        osc.start(tt);
        osc.stop(tt + 0.04);
      }
    }
  }
}

// ---------------- suspense: rufar de tambores + prato ----------------

function batidaCaixa(c, destino, t, volume) {
  const fonte = c.createBufferSource();
  fonte.buffer = bufferRuido(c);
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = aleatorio(1700, 2300);
  bp.Q.value = 0.8;
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(volume, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
  fonte.connect(bp).connect(g).connect(destino);
  fonte.start(t, Math.random() * 1.5, 0.12);
  // corpo do tambor
  const osc = c.createOscillator();
  osc.frequency.setValueAtTime(190, t);
  osc.frequency.exponentialRampToValueAtTime(120, t + 0.06);
  const go = c.createGain();
  go.gain.setValueAtTime(volume * 0.5, t);
  go.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
  osc.connect(go).connect(destino);
  osc.start(t);
  osc.stop(t + 0.08);
}

export function sintetizarRufar(c, destino, inicio, duracao) {
  let t = inicio;
  let mao = 0;
  while (t < inicio + duracao) {
    const x = (t - inicio) / duracao; // crescendo
    batidaCaixa(c, destino, t, (0.08 + 0.32 * x * x) * (mao++ % 2 ? 0.85 : 1));
    t += 0.045 - 0.012 * x; // acelera um pouco
  }
}

export function sintetizarPrato(c, destino, inicio) {
  const fonte = c.createBufferSource();
  fonte.buffer = bufferRuido(c);
  const hp = c.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 5000;
  const g = c.createGain();
  g.gain.setValueAtTime(0, inicio);
  g.gain.linearRampToValueAtTime(0.45, inicio + 0.005);
  g.gain.exponentialRampToValueAtTime(0.001, inicio + 1.8);
  fonte.connect(hp).connect(g).connect(destino);
  fonte.start(inicio, 0, 2);
  batidaCaixa(c, destino, inicio, 0.5);
  // bumbo
  const osc = c.createOscillator();
  osc.frequency.setValueAtTime(110, inicio);
  osc.frequency.exponentialRampToValueAtTime(45, inicio + 0.25);
  const go = c.createGain();
  go.gain.setValueAtTime(0.7, inicio);
  go.gain.exponentialRampToValueAtTime(0.001, inicio + 0.35);
  osc.connect(go).connect(destino);
  osc.start(inicio);
  osc.stop(inicio + 0.4);
}

export const DURACAO_SUSPENSE = 2.6; // segundos de rufar antes de revelar

// ---------------- reações ----------------

export const REACOES = {
  ovacao: (c, d, t) => { sintetizarAplausos(c, d, t, 5.5, 1); sintetizarGritos(c, d, t + 0.2, 5); sintetizarAssobios(c, d, t, 3); },
  aplausos: (c, d, t) => { sintetizarAplausos(c, d, t, 4.2, 0.75); sintetizarGritos(c, d, t + 0.3, 2); sintetizarAssobios(c, d, t, 1); },
  palmas: (c, d, t) => sintetizarAplausos(c, d, t, 3, 0.45),
  palmasTimidas: (c, d, t) => sintetizarAplausos(c, d, t, 2.2, 0.12),
  vaia: (c, d, t) => sintetizarVaia(c, d, t, 2.8, 0.7),
  vaiaForte: (c, d, t) => sintetizarVaia(c, d, t, 3.4, 1),
  rufar: (c, d, t) => sintetizarRufar(c, d, t, DURACAO_SUSPENSE),
  prato: (c, d, t) => sintetizarPrato(c, d, t),
  grilos: (c, d, t) => sintetizarGrilos(c, d, t, 3.5),
};

// qual reação a plateia tem para uma nota
export function reacaoParaNota(r) {
  if (!r || r.segundosCantados < 3 || r.pontos === 0) return "grilos";
  if (r.pontos >= 92) return "ovacao";
  if (r.pontos >= 80) return "aplausos";
  if (r.pontos >= 68) return "palmas";
  if (r.pontos >= 55) return "palmasTimidas";
  if (r.pontos >= 42) return "vaia";
  return "vaiaForte";
}

export function tocar(reacao) {
  if (!somLigado() || !REACOES[reacao]) return;
  const c = contexto();
  if (!c) return;
  REACOES[reacao](c, mestre, c.currentTime + 0.15);
}

// corta o que estiver tocando (ex.: pular o rufar de tambores)
export function silenciar() {
  pararTudo();
}
