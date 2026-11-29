// Modo competição: rodadas eliminatórias ("funil") até sobrar o campeão.
//
// Em cada rodada todos os que continuam cantam uma vez. No fim da rodada,
// a metade de baixo (arredondada para baixo) sai. Com 2 pessoas é a
// GRANDE FINAL: quem fizer mais pontos vence.
// Ex.: 8 → 4 → 2 → 🏆   |   5 → 3 → 2 → 🏆
//
// Estado guardado no localStorage para sobreviver a um recarregar da página.

import { sortearMusica } from "./catalogo.js";

const CHAVE = "palco-estrela:competicao";

export const MODOS_MUSICA = {
  sorteio: { titulo: "Sorteio individual", desc: "Cada pessoa recebe uma música sorteada da lista pronta." },
  mesma: { titulo: "Mesma música na rodada", desc: "Todo mundo canta a mesma música sorteada. Comparação justa!" },
  escolha: { titulo: "Cada um escolhe", desc: "Na sua vez, a pessoa escolhe a música que quiser." },
};

let contador = 0;
const novoId = () => `${Date.now().toString(36)}${(contador++).toString(36)}`;

function embaralhar(lista) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function musicasUsadas(c) {
  return c.rodadas.flatMap((r) => r.apresentacoes.map((a) => a.musica).filter(Boolean));
}

export function ativos(c) {
  return c.participantes.filter((p) => p.eliminadoNaRodada == null);
}

export function rodadaAtual(c) {
  return c.rodadas[c.rodadas.length - 1];
}

export function nomeDe(c, id) {
  return c.participantes.find((p) => p.id === id)?.nome || "?";
}

// quantas pessoas restam a cada rodada (para desenhar o funil)
export function funil(total) {
  const etapas = [total];
  let n = total;
  while (n > 2) {
    n -= Math.floor(n / 2);
    etapas.push(n);
  }
  if (total >= 2 && etapas[etapas.length - 1] !== 2) etapas.push(2);
  return etapas;
}

function montarRodada(c) {
  const vivos = ativos(c);
  const anterior = c.rodadas.length ? rodadaAtual(c) : null;
  // ordem: 1ª rodada aleatória; depois, de quem foi pior pra quem foi melhor (suspense!)
  let ordem;
  if (!anterior) ordem = embaralhar(vivos);
  else {
    const nota = new Map(anterior.apresentacoes.map((a) => [a.participanteId, a.resultado?.pontos ?? 0]));
    ordem = [...vivos].sort((a, b) => nota.get(a.id) - nota.get(b.id));
  }

  const usadas = musicasUsadas(c);
  const comum = c.musicaModo === "mesma" ? sortearMusica(usadas, c.genero) : null;
  const apresentacoes = ordem.map((p) => {
    let musica = null;
    if (comum) musica = comum;
    else if (c.musicaModo === "sorteio") {
      musica = sortearMusica(usadas, c.genero);
      usadas.push(musica);
    }
    return { participanteId: p.id, musica, resultado: null };
  });

  return {
    numero: c.rodadas.length + 1,
    final: vivos.length === 2,
    apresentacoes,
    eliminados: [],
    fechada: false,
  };
}

export function criarCompeticao({ nome, nomes, musicaModo, genero = "todas" }) {
  const participantes = nomes.map((n) => ({ id: novoId(), nome: n.trim().slice(0, 40), eliminadoNaRodada: null }));
  const c = {
    id: novoId(),
    nome: (nome || "").trim() || "Competição Palco Estrela",
    criadaEm: new Date().toISOString(),
    musicaModo,
    genero,
    participantes,
    rodadas: [],
    status: "andamento",
    campeaoId: null,
  };
  c.rodadas.push(montarRodada(c));
  return c;
}

export function proximaApresentacao(c) {
  const r = rodadaAtual(c);
  return r.apresentacoes.find((a) => !a.resultado) || null;
}

export function registrarResultado(c, participanteId, musica, resultado) {
  const r = rodadaAtual(c);
  return {
    ...c,
    rodadas: [
      ...c.rodadas.slice(0, -1),
      {
        ...r,
        apresentacoes: r.apresentacoes.map((a) =>
          a.participanteId === participanteId ? { ...a, musica: musica || a.musica, resultado } : a
        ),
      },
    ],
  };
}

// trocar a música sorteada de alguém (antes de cantar)
export function ressortear(c, participanteId) {
  const r = rodadaAtual(c);
  const nova = sortearMusica(musicasUsadas(c), c.genero || "todas");
  const trocarTodos = c.musicaModo === "mesma";
  return {
    ...c,
    rodadas: [
      ...c.rodadas.slice(0, -1),
      {
        ...r,
        apresentacoes: r.apresentacoes.map((a) =>
          !a.resultado && (trocarTodos || a.participanteId === participanteId) ? { ...a, musica: nova } : a
        ),
      },
    ],
  };
}

// classificação da rodada: pontos, depois afinação, depois ritmo
export function classificacaoDaRodada(r) {
  return [...r.apresentacoes].sort((a, b) => {
    const x = a.resultado || {}, y = b.resultado || {};
    return (y.pontos ?? -1) - (x.pontos ?? -1) || (y.afinacao ?? 0) - (x.afinacao ?? 0) || (y.ritmo ?? 0) - (x.ritmo ?? 0);
  });
}

export function rodadaCompleta(c) {
  return rodadaAtual(c).apresentacoes.every((a) => a.resultado);
}

// encerra a rodada: elimina a metade de baixo ou define o campeão
export function fecharRodada(c) {
  const r = rodadaAtual(c);
  const classif = classificacaoDaRodada(r);
  let participantes = c.participantes;
  let eliminados = [];
  let campeaoId = null;

  if (classif.length <= 2) {
    campeaoId = classif[0].participanteId;
    eliminados = classif.slice(1).map((a) => a.participanteId);
  } else {
    const sai = Math.floor(classif.length / 2);
    eliminados = classif.slice(classif.length - sai).map((a) => a.participanteId);
  }
  participantes = participantes.map((p) => (eliminados.includes(p.id) ? { ...p, eliminadoNaRodada: r.numero } : p));

  return {
    ...c,
    participantes,
    rodadas: [...c.rodadas.slice(0, -1), { ...r, eliminados, fechada: true }],
    status: campeaoId ? "fim" : "andamento",
    campeaoId,
  };
}

export function iniciarProximaRodada(c) {
  return { ...c, rodadas: [...c.rodadas, montarRodada(c)] };
}

// pódio: campeão, vice (perdeu a final) e 3º (melhor eliminado da rodada anterior à final)
export function podio(c) {
  if (!c.campeaoId) return [];
  const final = rodadaAtual(c);
  const classif = classificacaoDaRodada(final);
  const lugares = classif.map((a) => ({ id: a.participanteId, pontos: a.resultado?.pontos ?? 0 }));
  if (c.rodadas.length > 1) {
    const semi = c.rodadas[c.rodadas.length - 2];
    const terceiro = classificacaoDaRodada(semi).find((a) => semi.eliminados.includes(a.participanteId));
    if (terceiro) lugares.push({ id: terceiro.participanteId, pontos: terceiro.resultado?.pontos ?? 0 });
  }
  return lugares.slice(0, 3).map((l) => ({ ...l, nome: nomeDe(c, l.id) }));
}

export function salvarCompeticao(c) {
  try {
    if (c) localStorage.setItem(CHAVE, JSON.stringify(c));
    else localStorage.removeItem(CHAVE);
  } catch (e) {
    // sem armazenamento: segue só em memória
  }
}

export function carregarCompeticao() {
  try {
    const c = JSON.parse(localStorage.getItem(CHAVE));
    return c && c.status === "andamento" ? c : null;
  } catch (e) {
    return null;
  }
}
