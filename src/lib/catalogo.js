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
].map(([musica, artista], i) => ({ pos: i + 1, musica, artista }));

export function sortearMusica(excluir = []) {
  const usadas = new Set(excluir.map((m) => `${m.musica}|${m.artista}`));
  const livres = MAIS_CANTADAS.filter((m) => !usadas.has(`${m.musica}|${m.artista}`));
  const lista = livres.length ? livres : MAIS_CANTADAS;
  return lista[Math.floor(Math.random() * lista.length)];
}

// Nome curto do artista (primeiro nome da dupla/grupo) para o "artista" da busca
export function artistaPrincipal(artista) {
  return artista.split(/\s+e\s+|,/)[0].trim();
}
