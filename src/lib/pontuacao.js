// Motor de pontuação do karaokê.
//
// O YouTube não deixa o site acessar o áudio do vídeo, então não dá pra
// comparar com a melodia original. A nota combina três critérios:
//   • Ritmo (30%)        — canta quando a letra pede, silencia nos intervalos
//   • Afinação (50%)     — as notas sustentadas caem em notas musicais de verdade
//                          (medido relativo à própria "afinação base" do cantor,
//                          então quem canta um pouco acima/abaixo do Lá 440
//                          de forma consistente não perde ponto)
//   • Estabilidade (20%) — segura as notas sem oscilar
//
// A afinação é medida POR NOTA (o centro de cada nota sustentada) e a soma
// ponderada é esticada numa escala de 0 a 100 para separar bem os cantores.
//
// Uso: registrar() a cada quadro de análise (~25x/s), resultado() no fim.

const clamp01 = (x) => Math.max(0, Math.min(1, x));

// Desvio (em cents) da nota inteira mais próxima, dada uma afinação base.
function desvioCents(midi, base) {
  let f = midi - base;
  f = f - Math.round(f);
  return f * 100; // -50..50
}

export function notaAfinacao(absCents) {
  // centro da nota até 8 cents da nota certa = perfeito; 28+ cents = desafinado
  return clamp01(1 - (absCents - 8) / 20);
}

export function notaEstabilidade(saltoCents) {
  // deriva da nota (já sem vibrato) entre quadros: até 4 cents = firme; 32+ = tremido
  return clamp01(1 - (saltoCents - 4) / 28);
}

export class Pontuador {
  // linhas: [{ inicio, fim, texto }] em segundos (letra sincronizada) ou null
  constructor(linhas) {
    this.linhas = (linhas || []).filter((l) => l.texto.trim());
    this.temLetraSincronizada = this.linhas.length > 0;
    this.tempoCantar = 0; // tempo em que a letra pedia voz
    this.tempoCantando = 0; // ...e havia voz
    this.tempoPausa = 0; // tempo de intervalo (sem letra)
    this.tempoPausaSilencio = 0; // ...e estava em silêncio
    this.tempoTotal = 0;
    this.tempoVozTotal = 0;
    this.somaAfin = 0;
    this.pesoAfin = 0;
    this.somaEstab = 0;
    this.pesoEstab = 0;
    // média circular da fração de semitom → afinação base do cantor
    this.baseSin = 0;
    this.baseCos = 0;
    this.midiAnterior = null;
    this.janela = []; // últimas notas do trecho atual (média ≈ 200ms tira o vibrato)
    this.suaveAnterior = null;
    this.porLinha = new Map(); // índice → { cantar, cantando, afin, peso }
    this.segmento = null; // nota sustentada em andamento
    this.notasAvaliadas = 0;
  }

  indiceLinha(t) {
    // busca linear é suficiente (letras têm < 200 linhas)
    for (let i = 0; i < this.linhas.length; i++) {
      const l = this.linhas[i];
      if (t >= l.inicio && t < l.fim) return i;
    }
    return -1;
  }

  baseAtual() {
    if (this.baseSin === 0 && this.baseCos === 0) return 0;
    return Math.atan2(this.baseSin, this.baseCos) / (2 * Math.PI);
  }

  // t: segundo atual da música; dt: duração do quadro (s);
  // vozAtiva: há som de voz acima do ruído; midi: nota detectada ou null
  registrar(t, dt, vozAtiva, midi) {
    if (!(dt > 0) || dt > 0.5) return;
    this.tempoTotal += dt;
    if (vozAtiva) this.tempoVozTotal += dt;

    const idx = this.temLetraSincronizada ? this.indiceLinha(t) : -1;
    if (this.temLetraSincronizada) {
      if (idx >= 0) {
        this.tempoCantar += dt;
        if (vozAtiva) this.tempoCantando += dt;
      } else {
        this.tempoPausa += dt;
        if (!vozAtiva) this.tempoPausaSilencio += dt;
      }
    }

    let linha = null;
    if (idx >= 0) {
      linha = this.porLinha.get(idx) || { cantar: 0, cantando: 0, afin: 0, peso: 0 };
      linha.cantar += dt;
      if (vozAtiva) linha.cantando += dt;
      this.porLinha.set(idx, linha);
    }

    if (midi == null || !vozAtiva) {
      this.reiniciarTrecho();
      return;
    }

    const salto = this.midiAnterior == null ? null : Math.abs(midi - this.midiAnterior);
    this.midiAnterior = midi;
    if (salto == null || salto > 1) {
      // começo de nota ou troca de nota
      this.janela = [midi];
      this.suaveAnterior = null;
      return;
    }
    this.janela.push(midi);
    if (this.janela.length > 5) this.janela.shift();
    if (this.janela.length < 3) return;
    const suave = this.janela.reduce((a, b) => a + b, 0) / this.janela.length;
    const deriva = this.suaveAnterior == null ? null : Math.abs(suave - this.suaveAnterior);
    this.suaveAnterior = suave;
    if (deriva == null) return;

    // com letra sincronizada, só avalia a voz dentro dos versos
    if (this.temLetraSincronizada && idx < 0) return;

    this.somaEstab += notaEstabilidade(deriva * 100) * dt;
    this.pesoEstab += dt;

    // Afinação POR NOTA: junta os trechos sustentados de uma mesma nota e avalia
    // só o "centro" dela (mediana), ignorando a escorregada do começo e o vibrato.
    const seg = this.segmento;
    if (deriva < 0.15) {
      if (seg && Math.abs(suave - seg.soma / seg.n) > 0.5) this.fecharSegmento(); // trocou de nota
      if (!this.segmento) this.segmento = { valores: [], soma: 0, n: 0, dur: 0, linha };
      const sg = this.segmento;
      sg.valores.push(suave);
      sg.soma += suave;
      sg.n++;
      sg.dur += dt;
    } else {
      this.fecharSegmento(); // deslize entre notas
    }
  }

  // encerra a nota sustentada atual e pontua a afinação dela
  fecharSegmento() {
    const sg = this.segmento;
    this.segmento = null;
    if (!sg || sg.dur < 0.12) return;
    const ordenados = [...sg.valores].sort((x, y) => x - y);
    const centro = ordenados[Math.floor(ordenados.length / 2)];
    // afinação base do cantor: média circular móvel (perdoa quem vai
    // baixando ou subindo o tom aos poucos ao longo da música)
    const frac = centro - Math.floor(centro);
    const ang = 2 * Math.PI * frac;
    if (this.notasAvaliadas === 0) {
      this.baseCos = Math.cos(ang);
      this.baseSin = Math.sin(ang);
    } else {
      const a = 0.12;
      this.baseCos = this.baseCos * (1 - a) + Math.cos(ang) * a;
      this.baseSin = this.baseSin * (1 - a) + Math.sin(ang) * a;
    }
    this.notasAvaliadas++;
    const nota = notaAfinacao(Math.abs(desvioCents(centro, this.baseAtual())));
    const peso = Math.min(sg.dur, 1.5);
    this.somaAfin += nota * peso;
    this.pesoAfin += peso;
    if (sg.linha) {
      sg.linha.afin += nota * peso;
      sg.linha.peso += peso;
    }
  }

  reiniciarTrecho() {
    this.fecharSegmento();
    this.midiAnterior = null;
    this.janela = [];
    this.suaveAnterior = null;
  }

  // Nota de 0 a 100 de uma linha já cantada (para o feedback "Perfeito!")
  notaDaLinha(idx) {
    const l = this.porLinha.get(idx);
    if (!l || l.cantar < 0.3) return null;
    const presenca = clamp01(l.cantando / l.cantar / 0.6);
    const afin = l.peso > 0.2 ? l.afin / l.peso : 0;
    return Math.round(100 * presenca * (0.55 + 0.45 * afin));
  }

  resultado() {
    this.fecharSegmento();
    let ritmo;
    if (this.temLetraSincronizada && this.tempoCantar > 0) {
      // ninguém canta 100% do tempo (respiração), então 60% de presença já é nota cheia
      const presenca = clamp01(this.tempoCantar ? this.tempoCantando / this.tempoCantar / 0.6 : 0);
      const silencio = this.tempoPausa > 1 ? this.tempoPausaSilencio / this.tempoPausa : 1;
      ritmo = 0.8 * presenca + 0.2 * silencio * Math.min(1, presenca * 2);
    } else {
      ritmo = clamp01(this.tempoTotal ? this.tempoVozTotal / this.tempoTotal / 0.4 : 0);
    }

    const cantouOSuficiente = this.pesoAfin >= 1; // pelo menos 1s de notas sustentadas
    // afinação/estabilidade só valem por inteiro se a pessoa cantou boa parte da música
    const participacao = Math.min(1, ritmo / 0.5);
    const afinacao = cantouOSuficiente ? (this.somaAfin / this.pesoAfin) * participacao : 0;
    const estabilidade = cantouOSuficiente && this.pesoEstab > 0 ? (this.somaEstab / this.pesoEstab) * participacao : 0;

    const composta = 0.3 * ritmo + 0.5 * afinacao + 0.2 * estabilidade;

    // É um jogo de festa: quem canta de verdade fica entre ~35 e 95 e ganha
    // bônus divertidos. Nota baixa mesmo só pra quem só grita ou canta fora dos versos.
    const cantou = this.tempoVozTotal >= 3;
    let base = cantou ? Math.round(35 + 60 * Math.pow(clamp01((composta - 0.35) / 0.6), 0.8)) : 0;

    const bonus = [];
    if (cantou && this.tempoVozTotal >= 10) {
      const duracaoLetra = this.linhas.reduce((a, l) => a + (l.fim - l.inicio), 0);
      const presencaBruta = this.tempoCantar ? this.tempoCantando / this.tempoCantar : this.tempoVozTotal / Math.max(1, this.tempoTotal);
      const ateOFim = this.temLetraSincronizada
        ? duracaoLetra > 0 && this.tempoCantar / duracaoLetra >= 0.85 && presencaBruta >= 0.4
        : this.tempoTotal >= 90 && presencaBruta >= 0.3;
      if (ateOFim) bonus.push({ nome: "Cantou até o fim", pontos: 3 });
      if (presencaBruta >= 0.75) bonus.push({ nome: "Fôlego de sobra", pontos: 2 });
      const sorte = Math.floor(Math.random() * 5);
      if (sorte > 0) bonus.push({ nome: "Bônus surpresa da Lumi 🍀", pontos: sorte });
    }
    const pontos = Math.min(100, base + bonus.reduce((a, b) => a + b.pontos, 0));
    return {
      pontos,
      base,
      bonus,
      ritmo: Math.round(100 * ritmo),
      afinacao: Math.round(100 * afinacao),
      estabilidade: Math.round(100 * estabilidade),
      segundosCantados: Math.round(this.tempoVozTotal),
    };
  }
}

export function classificacao(pontos) {
  if (pontos >= 92) return { titulo: "Estrela do palco!", emoji: "🌟" };
  if (pontos >= 82) return { titulo: "Arrasou!", emoji: "🎤" };
  if (pontos >= 70) return { titulo: "Mandou muito bem!", emoji: "👏" };
  if (pontos >= 56) return { titulo: "Plateia animada!", emoji: "🎶" };
  if (pontos >= 42) return { titulo: "Coragem é tudo!", emoji: "💃" };
  return { titulo: "O importante é se divertir!", emoji: "🥳" };
}

export function feedbackLinha(nota) {
  if (nota == null) return null;
  if (nota >= 88) return "Perfeito!";
  if (nota >= 72) return "Show!";
  if (nota >= 55) return "Boa!";
  if (nota >= 30) return "Vai que vai!";
  return null;
}
