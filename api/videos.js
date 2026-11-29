// Função serverless (Vercel): busca vídeos no YouTube pela API oficial.
// A chave YOUTUBE_API_KEY fica só no servidor.
//
// GET /api/videos?q=evidencias+karaoke
// → { videos: [{ id, titulo, canal, thumb, duracao, views }] }
//
// Cota grátis da API: 10.000 unidades/dia; cada busca gasta ~101.
// As respostas ficam em cache na CDN da Vercel por 1 dia, então buscas
// repetidas (a mesma música) não gastam cota de novo.

const API = "https://www.googleapis.com/youtube/v3";

// "PT3M45S" → 225
function duracaoISO(iso) {
  const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(iso || "");
  if (!m) return null;
  return (Number(m[1]) || 0) * 3600 + (Number(m[2]) || 0) * 60 + (Number(m[3]) || 0);
}

function decodificarEntidades(s) {
  return (s || "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

export default async function handler(req, res) {
  const chave = process.env.YOUTUBE_API_KEY;
  if (!chave) {
    res.status(501).json({ erro: "sem_chave" });
    return;
  }
  const q = String(req.query.q || "").trim().slice(0, 120);
  if (!q) {
    res.status(400).json({ erro: "sem_busca" });
    return;
  }

  try {
    const busca = new URL(`${API}/search`);
    busca.search = new URLSearchParams({
      part: "snippet",
      type: "video",
      maxResults: "12",
      q,
      videoEmbeddable: "true", // só vídeos que podem tocar fora do YouTube
      videoSyndicated: "true",
      safeSearch: "moderate",
      relevanceLanguage: "pt",
      key: chave,
    }).toString();
    const r1 = await fetch(busca);
    const d1 = await r1.json();
    if (!r1.ok) {
      const motivo = d1?.error?.errors?.[0]?.reason;
      res.status(r1.status === 403 && motivo === "quotaExceeded" ? 429 : 502).json({ erro: motivo || "youtube" });
      return;
    }
    const ids = (d1.items || []).map((i) => i.id.videoId).filter(Boolean);
    if (!ids.length) {
      res.setHeader("Cache-Control", "s-maxage=86400, stale-while-revalidate=604800");
      res.status(200).json({ videos: [] });
      return;
    }

    const det = new URL(`${API}/videos`);
    det.search = new URLSearchParams({ part: "contentDetails,statistics,status", id: ids.join(","), key: chave }).toString();
    const r2 = await fetch(det);
    const d2 = await r2.json();
    const detalhes = new Map((d2.items || []).map((v) => [v.id, v]));

    const videos = (d1.items || [])
      .map((i) => {
        const d = detalhes.get(i.id.videoId);
        if (d && d.status && d.status.embeddable === false) return null;
        return {
          id: i.id.videoId,
          titulo: decodificarEntidades(i.snippet.title),
          canal: decodificarEntidades(i.snippet.channelTitle),
          thumb: i.snippet.thumbnails?.medium?.url || `https://i.ytimg.com/vi/${i.id.videoId}/mqdefault.jpg`,
          duracao: d ? duracaoISO(d.contentDetails?.duration) : null,
          views: d ? Number(d.statistics?.viewCount || 0) : null,
        };
      })
      .filter(Boolean);

    res.setHeader("Cache-Control", "s-maxage=86400, stale-while-revalidate=604800");
    res.status(200).json({ videos });
  } catch (e) {
    res.status(502).json({ erro: "falha" });
  }
}
