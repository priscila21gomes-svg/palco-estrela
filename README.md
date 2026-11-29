# Palco Estrela · Karaokê

Karaokê no navegador: busque a música, escolha (e pré-visualize) um vídeo do YouTube, cante com a letra sincronizada e receba uma nota de 0 a 100 com ranking.

- **Letras** sincronizadas do [LRCLIB](https://lrclib.net) (grátis, sem chave), ou coladas manualmente. Também dá pra cantar só com o vídeo (karaokês já mostram a letra).
- **Vídeos** buscados dentro do app, com prévia antes de cantar. Só aparecem vídeos que podem tocar fora do YouTube, e os que têm a mesma duração da letra ganham o selo "encaixa na letra".
- **123 músicas prontas** em abas: Todas, Mais cantadas (47), Sertanejo, MPB, Pagode, Rock nacional, Internacional e Taylor & Sabrina, com filtro e sorteio por gênero. Ao tocar em uma, o app acha a letra e um vídeo de karaokê sozinho.
- **Plateia**: no fim de cada música a plateia reage, com ovação, aplausos e palmas para quem foi bem, vaia (de brincadeira) para quem foi mal e grilos se ninguém cantou. Os sons são sintetizados no navegador (`src/lib/sons.js`, sem arquivos de áudio); o botão "Plateia" no topo liga/desliga.
- **Lumi**, a estrelinha mascote, comenta cada resultado: elogia quem arrasou e zoa (com carinho) quem desafinou.
- **Dois modos**:
  - **Livre**: cada um canta o que quiser e a nota vai pro ranking.
  - **Competição**: rodadas eliminatórias. Todos cantam, a metade com menos pontos sai, até a grande final com 2 (ex.: 8 → 4 → 2 → 🏆). As músicas podem ser sorteadas para cada um, a mesma para todos na rodada, ou escolhidas na hora. Termina com pódio e confete.
- **Modo TV**: tela cheia com letra e placar grandes, para espelhar na TV (HDMI ou transmitir a aba). Atalhos: espaço ativa o microfone / toca / pausa; Esc sai.
- **Nota**: ritmo (30%), afinação (50%) e estabilidade (20%), calculadas no próprio navegador a partir do microfone. A régua é generosa (a ideia é se divertir), mas ainda separa quem canta afinado e no tempo. Nada é gravado ou enviado.
- **Ranking** por música, melhores notas e cantores, no Supabase (ou no navegador, se o Supabase não estiver configurado).

> O YouTube não libera o áudio dos vídeos, então a nota não compara com o cantor original: é um "modo festa" que premia quem canta afinado e no tempo. Cante de fone de ouvido.

## Rodando localmente

```bash
npm install
npm run dev
```

A busca de vídeos é uma função de servidor (`api/videos.js`). Com `npm run dev` ela não roda, e o app mostra a opção de colar o link. Para testar a busca localmente, use `npx vercel dev`.

## Deploy na Vercel

1. Na Vercel: **Add New → Project** → importe este repositório (Vite é detectado sozinho).
2. Em **Settings → Environment Variables**, adicione:
   - `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`: ranking compartilhado (opcional).
   - `YOUTUBE_API_KEY`: busca de vídeos dentro do app (opcional, mas é o que evita ter que ir ao YouTube).
3. Faça o deploy (ou um novo deploy, se adicionou as variáveis depois).

### Chave da API do YouTube (grátis)

1. Acesse [console.cloud.google.com](https://console.cloud.google.com) e crie um projeto (ex.: `palco-estrela`).
2. Em **APIs e serviços → Biblioteca**, procure **YouTube Data API v3** e clique em **Ativar**.
3. Em **APIs e serviços → Credenciais → Criar credenciais → Chave de API**. Copie a chave.
4. (Recomendado) Em **Restrições da API**, limite a chave à *YouTube Data API v3*.
5. Cole a chave na Vercel como `YOUTUBE_API_KEY` (marque pelo menos *Production*) e faça um novo deploy. Se o botão **Redeploy** disser que existe um deploy mais recente, use o do topo da lista em **Deployments** (ou envie qualquer commit para `main`).

A cota grátis é de 10.000 unidades por dia; cada busca gasta cerca de 101, ou seja, ~100 buscas diferentes por dia. Buscas repetidas ficam em cache por 24h e não gastam cota.

### Supabase (ranking)

Rode [`supabase/schema.sql`](./supabase/schema.sql) no SQL Editor do projeto. A tabela `karaoke_pontuacoes` permite ver o ranking e registrar notas, mas não editar nem apagar.

## Estrutura

- `api/videos.js`: busca de vídeos (servidor, guarda a chave do YouTube)
- `src/lib/`: detecção de nota (`pitch.js`), pontuação (`pontuacao.js`), letras, YouTube, ranking
- `src/lib/catalogo.js`: músicas prontas por gênero · `src/lib/sons.js`: sons da plateia · `src/lib/frases.js`: falas da Lumi · `src/lib/competicao.js`: regras da competição (funil, pódio)
- `src/components/`: telas (`Inicio`, `Catalogo`, `Preparar`, `EscolherVideo`, `Palco`, `Resultado`, `Ranking`, `Competicao`) e o cenário (`Cenario`, `Logo`)
