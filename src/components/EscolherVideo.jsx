import { useEffect, useState } from "react";
import { ChevronLeft, Loader2, Play, Search, Mic, X, ExternalLink, Link2, Check } from "lucide-react";
import { buscarVideos, SemChaveYouTube, fmtViews, fmtTempo } from "../lib/videos.js";
import { extrairVideoId, urlBuscaKaraoke } from "../lib/youtube.js";

const ESTILOS = [
  { id: "karaoke", rotulo: "Karaokê" },
  { id: "playback", rotulo: "Playback" },
  { id: "instrumental", rotulo: "Instrumental" },
  { id: "letra", rotulo: "Com a voz original" },
];

function consulta(musica, estilo) {
  return `${musica.artista || ""} ${musica.musica} ${estilo}`.replace(/\s+/g, " ").trim();
}

// vídeo com a mesma duração da letra → a letra sincronizada encaixa
function tempoBate(video, musica) {
  return musica.lrc && musica.duracao && video.duracao && Math.abs(video.duracao - musica.duracao) <= 4;
}

export default function EscolherVideo({ musica, onVoltar, onEscolher, rotuloVoltar = "Outra música" }) {
  const [estilo, setEstilo] = useState("karaoke");
  const [q, setQ] = useState(() => consulta(musica, "karaoke"));
  const [campo, setCampo] = useState(q);
  const [videos, setVideos] = useState(null);
  const [erro, setErro] = useState("");
  const [semBusca, setSemBusca] = useState(false);
  const [previa, setPrevia] = useState(null);
  const [link, setLink] = useState("");

  useEffect(() => {
    let vivo = true;
    setVideos(null);
    setErro("");
    buscarVideos(q)
      .then((v) => {
        if (!vivo) return;
        // os que encaixam com a letra primeiro, mantendo a ordem de relevância
        setVideos([...v.filter((x) => tempoBate(x, musica)), ...v.filter((x) => !tempoBate(x, musica))]);
      })
      .catch((e) => {
        if (!vivo) return;
        if (e instanceof SemChaveYouTube) setSemBusca(true);
        else setErro(e.message);
        setVideos([]);
      });
    return () => { vivo = false; };
  }, [q, musica]);

  const trocarEstilo = (id) => {
    setEstilo(id);
    const nova = consulta(musica, id);
    setCampo(nova);
    setQ(nova);
  };

  const idLink = extrairVideoId(link);

  return (
    <>
      <div className="linha entre" style={{ marginBottom: 12 }}>
        <button className="voltar" onClick={onVoltar}><ChevronLeft size={16} /> {rotuloVoltar}</button>
        <span className="pequeno">
          <b style={{ color: "var(--text)" }}>{musica.musica}</b>{musica.artista ? ` · ${musica.artista}` : ""}
          {musica.lrc ? " · letra no tempo ✓" : musica.texto ? " · letra sem tempo" : " · letra pelo vídeo"}
        </span>
      </div>

      <section className="cartao">
        <h2 className="cartao__titulo"><Play size={20} /> <span>Escolha o vídeo <span className="texto-ouro">para cantar</span></span></h2>

        {!semBusca && (
          <>
            <div className="chips" style={{ marginBottom: 12 }}>
              {ESTILOS.map((e) => (
                <button key={e.id} className={`chip ${estilo === e.id ? "chip--ativo" : ""}`} onClick={() => trocarEstilo(e.id)}>{e.rotulo}</button>
              ))}
            </div>
            <form className="busca busca--compacta" style={{ marginBottom: 16 }} onSubmit={(e) => { e.preventDefault(); campo.trim() && setQ(campo.trim()); }}>
              <input className="campo campo--pequeno" value={campo} onChange={(e) => setCampo(e.target.value)} aria-label="Buscar vídeos" />
              <button className="botao botao--pequeno"><Search size={16} /> Buscar</button>
            </form>

            {videos === null && <div className="centro"><Loader2 className="giro" /> Procurando vídeos…</div>}
            {erro && <p className="erro">{erro}</p>}
            {videos && videos.length === 0 && !erro && <p className="pequeno">Nenhum vídeo encontrado. Tente outro estilo ou mude a busca.</p>}
            {videos && videos.length > 0 && (
              <div className="videos">
                {videos.map((v) => (
                  <button key={v.id} className="video" onClick={() => setPrevia(v)}>
                    <div className="video__capa">
                      <img src={v.thumb} alt="" loading="lazy" />
                      <div className="video__play"><span><Play size={22} fill="currentColor" /></span></div>
                      {v.duracao != null && <span className="video__duracao">{fmtTempo(v.duracao)}</span>}
                      {tempoBate(v, musica) && <span className="video__selo selo selo--ok"><Check size={11} /> encaixa na letra</span>}
                    </div>
                    <div className="video__info">
                      <div className="video__titulo">{v.titulo}</div>
                      <div className="video__canal">{v.canal}{v.views ? ` · ${fmtViews(v.views)} views` : ""}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {semBusca && (
          <p className="aviso" style={{ marginBottom: 14 }}>
            <Search size={16} />
            <span>A busca de vídeos dentro do app ainda não foi ativada (falta a chave da API do YouTube; veja o README). Por enquanto, abra o YouTube, copie o link do vídeo e cole aqui.</span>
          </p>
        )}

        <div className={semBusca ? "" : "mt"} style={semBusca ? {} : { paddingTop: 14, borderTop: "1px solid var(--line-soft)" }}>
          {!semBusca && <p className="pequeno" style={{ margin: "0 0 8px" }}><Link2 size={13} style={{ verticalAlign: -2 }} /> Já tem um vídeo em mente? Cole o link:</p>}
          <div className="busca busca--compacta">
            {semBusca && (
              <a className="botao botao--fantasma botao--pequeno" href={urlBuscaKaraoke(musica.artista, musica.musica)} target="_blank" rel="noreferrer">
                <ExternalLink size={15} /> Abrir YouTube
              </a>
            )}
            <input className="campo campo--pequeno" placeholder="https://www.youtube.com/watch?v=…" value={link} onChange={(e) => setLink(e.target.value)} aria-label="Link do YouTube" />
            <button className="botao botao--pequeno" disabled={!idLink} onClick={() => setPrevia({ id: idLink, titulo: "Vídeo do link", canal: "" })}>
              <Play size={15} /> Ver
            </button>
          </div>
          {link && !idLink && <p className="erro">Esse link não parece ser de um vídeo do YouTube.</p>}
        </div>
      </section>

      {previa && <Previa video={previa} musica={musica} onFechar={() => setPrevia(null)} onEscolher={() => onEscolher(previa)} />}
    </>
  );
}

function Previa({ video, musica, onFechar, onEscolher }) {
  useEffect(() => {
    const esc = (e) => e.key === "Escape" && onFechar();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onFechar]);

  return (
    <div className="modal-fundo" onClick={onFechar} role="dialog" aria-modal="true" aria-label="Pré-visualização do vídeo">
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal__video">
          <iframe
            src={`https://www.youtube.com/embed/${video.id}?autoplay=1&playsinline=1&rel=0`}
            title={video.titulo}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        </div>
        <div className="modal__corpo">
          <div className="linha entre" style={{ alignItems: "flex-start", flexWrap: "nowrap" }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 600 }}>{video.titulo}</div>
              <div className="pequeno">{video.canal}{video.duracao ? ` · ${fmtTempo(video.duracao)}` : ""}</div>
            </div>
            <button className="ajuste" onClick={onFechar} aria-label="Fechar"><X size={16} /></button>
          </div>
          {tempoBate(video, musica) && <p className="pequeno" style={{ color: "var(--ok)" }}>✓ A duração bate com a letra sincronizada: deve encaixar certinho.</p>}
          <div className="modal__acoes">
            <button className="botao" onClick={onEscolher}><Mic size={18} /> Cantar com este vídeo</button>
            <button className="botao botao--fantasma" onClick={onFechar}>Ver outros</button>
          </div>
        </div>
      </div>
    </div>
  );
}
