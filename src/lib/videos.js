// Cliente da busca de vídeos (/api/videos).

export class SemChaveYouTube extends Error {}
export class CotaEsgotada extends Error {}

const cache = new Map();

export async function buscarVideos(q) {
  const k = q.trim().toLowerCase();
  if (cache.has(k)) return cache.get(k);
  const res = await fetch(`/api/videos?q=${encodeURIComponent(q.trim())}`);
  if (res.status === 501) throw new SemChaveYouTube("A busca de vídeos ainda não foi configurada.");
  // sem a função (ex.: rodando com `vite` puro) a resposta é o index.html
  const tipo = res.headers.get("content-type") || "";
  if (res.status === 404 || !tipo.includes("json")) throw new SemChaveYouTube("A busca de vídeos não está disponível aqui.");
  if (res.status === 429) throw new CotaEsgotada("A cota diária de buscas no YouTube acabou. Volta amanhã ou cole um link.");
  if (!res.ok) throw new Error("Não consegui buscar vídeos agora.");
  const { videos } = await res.json();
  cache.set(k, videos);
  return videos;
}

export function fmtViews(n) {
  if (n == null) return "";
  if (n >= 1e6) return `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(".", ",")} mi`;
  if (n >= 1e3) return `${Math.round(n / 1e3)} mil`;
  return String(n);
}

export function fmtTempo(s) {
  if (!Number.isFinite(s)) return "–";
  const m = Math.floor(s / 60);
  return `${m}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
}
