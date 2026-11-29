// Frases da Lumi no fim de cada apresentação.
// Nota boa: elogio rasgado. Nota ruim: zoação de leve (sempre com carinho).

const POR_FAIXA = [
  {
    min: 92,
    humor: "arrasou",
    frases: [
      "ARRASOU! Pode assinar o contrato com a gravadora!",
      "Isso não foi karaokê, foi SHOW! Cadê o bis?",
      "Que voz! Até eu, que sou estrela, fiquei com inveja.",
      "Parou tudo! A vizinhança inteira tá aplaudindo da janela.",
      "Nota de diva! Já pode cobrar ingresso.",
    ],
  },
  {
    min: 82,
    humor: "arrasou",
    frases: [
      "Arrasou! Só faltou o figurino de paetê.",
      "Mandou muito! O microfone até pediu autógrafo.",
      "Afinação de respeito! Já pode ir pro próximo palco.",
      "Que entrega! A plateia tá de pé (eu também).",
    ],
  },
  {
    min: 70,
    humor: "feliz",
    frases: [
      "Bonito de ver! Mais uns ensaios no chuveiro e vira profissional.",
      "Mandou bem! Quase dava pra vender o CD.",
      "Tá afinadinho! O chuveiro de casa tá orgulhoso.",
      "Bom demais! Só um errinho aqui, outro ali, ninguém percebeu. (Eu percebi.)",
    ],
  },
  {
    min: 55,
    humor: "torcendo",
    frases: [
      "Foi bem! O vizinho até parou de reclamar.",
      "Teve emoção, teve entrega… a afinação é que tirou folga.",
      "Quase lá! Faltou só um pouquinho de ensaio (e de nota certa).",
      "Animou a galera! Isso também conta, tá?",
    ],
  },
  {
    min: 35,
    humor: "zoando",
    frases: [
      "Que coragem! A música não sabia que dava pra cantar desse jeito.",
      "Desafinou, mas com estilo! Isso é arte contemporânea.",
      "Os cachorros da rua começaram a uivar junto. Isso é conexão!",
      "Foi uma interpretação… criativa. Muito criativa.",
      "O compositor sentiu um arrepio agora. Não sei se foi de emoção.",
    ],
  },
  {
    min: 1,
    humor: "chocada",
    frases: [
      "Hmm… você cantou ou só tava testando se o microfone funcionava?",
      "Tapei os ouvidos, mas amei a sua coragem!",
      "Essa nota foi tão fora que nem o GPS acha.",
      "O importante é que você se divertiu. Né? NÉ?",
      "Já pensou em seguir carreira na dança? Só pergunto.",
    ],
  },
];

const SEM_VOZ = [
  "Silêncio total… foi um show de mímica? Confere se o microfone tá ligado!",
  "Não ouvi nada! Ou o microfone tirou folga, ou foi o show mais tímido da história.",
];

// comentário extra pelo critério mais fraco
const DETALHES = {
  ritmo: [
    "Dica da Lumi: a voz entrou mais atrasada que ônibus em dia de chuva. Fica de olho na letra!",
    "Dica da Lumi: o ritmo foi pra um lado e a música pro outro.",
  ],
  afinacao: [
    "Dica da Lumi: ritmo de sobra, afinação de folga.",
    "Dica da Lumi: algumas notas fugiram do tom. Tente cantar mais perto da melodia.",
  ],
  estabilidade: [
    "Dica da Lumi: voz mais tremida que gelatina. Respira fundo e segura a nota!",
    "Dica da Lumi: segura a nota firme, sem balançar.",
  ],
};

const sortear = (lista) => lista[Math.floor(Math.random() * lista.length)];

export function fraseDoResultado(r) {
  if (!r || r.segundosCantados < 3 || r.pontos === 0) {
    return { humor: "chocada", frase: sortear(SEM_VOZ), detalhe: null };
  }
  const faixa = POR_FAIXA.find((f) => r.pontos >= f.min) || POR_FAIXA[POR_FAIXA.length - 1];
  let detalhe = null;
  if (r.pontos < 82) {
    const [pior] = Object.entries({ ritmo: r.ritmo, afinacao: r.afinacao, estabilidade: r.estabilidade }).sort((a, b) => a[1] - b[1]);
    if (pior && pior[1] < 75) detalhe = sortear(DETALHES[pior[0]]);
  }
  return { humor: faixa.humor, frase: sortear(faixa.frases), detalhe };
}

export const FRASES_ELIMINACAO = [
  "Saiu do palco, mas não do nosso coração. 💛",
  "Tchau, tchau! Mas volta na próxima, viu?",
  "Fim da linha… por hoje! A revanche tá marcada.",
];

export const FRASES_CAMPEAO = [
  "Coroa mais que merecida! Quero autógrafo!",
  "A estrela da noite brilhou mais que eu. E olha que eu sou uma estrela!",
  "Que vitória! Pode subir no sofá e agradecer aos fãs.",
];

export const DICAS_INICIO = [
  "Oi, eu sou a Lumi! Escolhe uma música e solta a voz!",
  "Psiu: cante de fone de ouvido que a nota fica certinha.",
  "Sem vergonha! Aqui ninguém julga… só eu, e eu sou gente boa.",
  "Chama a galera pro Modo Competição e descobre quem é a estrela da casa!",
];

export { sortear };
