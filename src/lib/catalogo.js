// As mais cantadas nos karaokês (lista enviada pela dona do projeto).
// Repetidas na lista original (Evidências, Cheia de Manias, Primeiros Erros)
// aparecem uma vez só.

export const MAIS_CANTADAS = [
  ["Tentei Te Esquecer", "Matogrosso & Mathias"],
  ["Evidências", "Chitãozinho & Xororó"],
  ["Tempo Perdido", "Legião Urbana"],
  ["Boate Azul", "Bruno & Marrone"],
  ["Tubarões", "Diego & Victor Hugo"],
  ["Cheia de Manias", "Raça Negra"],
  ["P do Pecado", "Menos é Mais e Simone Mendes"],
  ["Pais e Filhos", "Legião Urbana"],
  ["Dormi na Praça", "Bruno & Marrone"],
  ["Coração Bandido", "Marília Mendonça e Maiara & Maraisa"],
  ["Infiel", "Marília Mendonça"],
  ["Sonho de Amor", "Natanzinho Lima"],
  ["Whisky a Go Go", "Roupa Nova"],
  ["Quarta Cadeira", "Matheus & Kauan"],
  ["Someone Like You", "Adele"],
  ["Coração Partido", "Grupo Menos é Mais"],
  ["Eu Te Seguro", "Panda"],
  ["Até Que Durou", "Péricles"],
  ["Vagalumes", "Pollo"],
  ["Garçom", "Reginaldo Rossi"],
  ["Anna Júlia", "Los Hermanos"],
  ["Será", "Legião Urbana"],
  ["Te Esperando", "Luan Santana"],
  ["Peão Todo Tatuado", "Jeninho & Mariana Fagundes"],
  ["Leão", "Marília Mendonça"],
  ["Na Sua Estante", "Pitty"],
  ["50 Reais", "Naiara Azevedo"],
  ["Baby", "Justin Bieber"],
  ["Foi Por Conveniência", "Marília Mendonça"],
  ["Olha Onde Eu Tô", "Ana Castela"],
  ["Quem de Nós Dois", "Ana Carolina"],
  ["Pássaro de Fogo", "Paula Fernandes"],
  ["Medo Bobo", "Maiara & Maraisa"],
  ["Vida Vazia", "Bruno & Marrone"],
  ["Como Eu Quero", "Kid Abelha"],
  ["Menina Veneno", "Ritchie"],
  ["Primeiros Erros", "Capital Inicial"],
  ["O Que Falta em Você Sou Eu", "Marília Mendonça"],
  ["Mulher de Fases", "Raimundos"],
  ["Quem Ama Não Machuca", "Pablo"],
  ["Robocop Gay", "Mamonas Assassinas"],
  ["Estoy Aquí", "Shakira"],
  ["Convite de Casamento", "Gian & Giovani"],
  ["Não Deixe o Samba Morrer", "Alcione"],
  ["Não Aprendi Dizer Adeus", "Leandro & Leonardo"],
  ["Ai Se Eu Te Pego", "Michel Teló"],
  ["Bete Balanço", "Barão Vermelho"],
].map(([musica, artista], i) => ({ pos: i + 1, musica, artista, genero: "top" }));

// Mais 50, por gênero (segunda lista enviada pela dona do projeto)
const POR_GENERO = {
  sertanejo: [
    ["Pense em Mim", "Leandro & Leonardo"],
    ["É o Amor", "Zezé Di Camargo & Luciano"],
    ["Ainda Ontem Chorei de Saudade", "João Mineiro & Marciano"],
    ["Boate Azul", "Joaquim & Manuel"],
    ["Fio de Cabelo", "Chitãozinho & Xororó"],
    ["Dois Corações e Uma História", "Zezé Di Camargo & Luciano"],
    ["A Lenda", "Sandy & Junior"],
    ["Chora, Me Liga", "João Bosco & Vinícius"],
    ["Amigo Apaixonado", "Victor & Leo"],
    ["Borboletas", "Victor & Leo"],
    ["Cuida Bem Dela", "Henrique & Juliano"],
    ["Propaganda", "Jorge & Mateus"],
    ["Atrasadinha", "Felipe Araújo e Ferrugem"],
    ["Todo Mundo Vai Sofrer", "Marília Mendonça"],
    ["Erro Gostoso", "Simone Mendes"],
  ],
  mpb: [
    ["Como Nossos Pais", "Elis Regina"],
    ["O Segundo Sol", "Cássia Eller"],
    ["Malandragem", "Cássia Eller"],
    ["Palco", "Gilberto Gil"],
    ["Anunciação", "Alceu Valença"],
    ["Velha Infância", "Tribalistas"],
    ["Ainda Bem", "Marisa Monte"],
    ["Amei Te Ver", "Tiago Iorc"],
    ["Meu Erro", "Os Paralamas do Sucesso"],
    ["Lanterna dos Afogados", "Os Paralamas do Sucesso"],
    ["Sina", "Djavan"],
    ["Dona Cila", "Maria Gadú"],
  ],
  pagode: [
    ["Depois do Prazer", "Só Pra Contrariar"],
    ["Essa Tal Liberdade", "Só Pra Contrariar"],
    ["Temporal", "Art Popular"],
    ["Telegrama", "Exaltasamba"],
    ["Me Apaixonei pela Pessoa Errada", "Exaltasamba"],
    ["Gamei", "Exaltasamba"],
    ["Tá Vendo Aquela Lua", "Exaltasamba"],
    ["Deixa Acontecer", "Grupo Revelação"],
    ["Coração Radiante", "Grupo Revelação"],
    ["Livre Pra Voar", "Exaltasamba"],
    ["Lancinho", "Turma do Pagode"],
    ["Melhor Eu Ir", "Péricles"],
  ],
  internacional: [
    ["My Heart Will Go On", "Celine Dion"],
    ["I Will Always Love You", "Whitney Houston"],
    ["Total Eclipse of the Heart", "Bonnie Tyler"],
    ["Dancing Queen", "ABBA"],
    ["Take on Me", "a-ha"],
    ["Like a Prayer", "Madonna"],
    ["Torn", "Natalie Imbruglia"],
    ["Complicated", "Avril Lavigne"],
    ["Don't Speak", "No Doubt"],
    ["Every Breath You Take", "The Police"],
    ["Shallow", "Lady Gaga e Bradley Cooper"],
  ],
  rock: [
    ["Impossível", "Biquini Cavadão"],
    ["Vento Ventania", "Biquini Cavadão"],
    ["Tédio", "Biquini Cavadão"],
    ["Zé Ninguém", "Biquini Cavadão"],
    ["Timidez", "Biquini Cavadão"],
    ["Janaína", "Biquini Cavadão"],
    ["Dani", "Biquini Cavadão"],
    ["Em Algum Lugar no Tempo", "Biquini Cavadão"],
  ],
  pop: [
    ["Shake It Off", "Taylor Swift"],
    ["Love Story", "Taylor Swift"],
    ["Blank Space", "Taylor Swift"],
    ["You Belong With Me", "Taylor Swift"],
    ["Anti-Hero", "Taylor Swift"],
    ["Cruel Summer", "Taylor Swift"],
    ["Style", "Taylor Swift"],
    ["We Are Never Ever Getting Back Together", "Taylor Swift"],
    ["Cardigan", "Taylor Swift"],
    ["Enchanted", "Taylor Swift"],
    ["Espresso", "Sabrina Carpenter"],
    ["Please Please Please", "Sabrina Carpenter"],
    ["Feather", "Sabrina Carpenter"],
    ["Taste", "Sabrina Carpenter"],
    ["Nonsense", "Sabrina Carpenter"],
    ["Bed Chem", "Sabrina Carpenter"],
    ["Juno", "Sabrina Carpenter"],
    ["Manchild", "Sabrina Carpenter"],
  ],
};

export const GENEROS = [
  { id: "todas", rotulo: "✨ Todas" },
  { id: "top", rotulo: "🔥 Mais cantadas" },
  { id: "sertanejo", rotulo: "🤠 Sertanejo" },
  { id: "mpb", rotulo: "🎸 MPB" },
  { id: "pagode", rotulo: "🥁 Pagode" },
  { id: "rock", rotulo: "🤘 Rock nacional" },
  { id: "internacional", rotulo: "🌎 Internacional" },
  { id: "pop", rotulo: "💖 Taylor & Sabrina" },
];

export const CATALOGO = [
  ...MAIS_CANTADAS,
  ...Object.entries(POR_GENERO).flatMap(([genero, lista]) =>
    lista.map(([musica, artista], i) => ({ pos: i + 1, musica, artista, genero }))
  ),
];

export function musicasDoGenero(genero) {
  if (!genero || genero === "todas") return CATALOGO.map((m, i) => ({ ...m, pos: i + 1 }));
  return CATALOGO.filter((m) => m.genero === genero);
}

export function sortearMusica(excluir = [], genero = "todas") {
  const usadas = new Set(excluir.map((m) => `${m.musica}|${m.artista}`));
  const base = musicasDoGenero(genero);
  const livres = base.filter((m) => !usadas.has(`${m.musica}|${m.artista}`));
  const lista = livres.length ? livres : base;
  return lista[Math.floor(Math.random() * lista.length)];
}

// Nome curto do artista (primeiro nome da dupla/grupo) para o "artista" da busca
export function artistaPrincipal(artista) {
  return artista.split(/\s+e\s+|,/)[0].trim();
}
