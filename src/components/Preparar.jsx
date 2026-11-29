import { useEffect, useState } from "react";
import { Loader2, Mic, RefreshCw, Shuffle, ChevronLeft } from "lucide-react";
import { buscarLetras, melhorLetra } from "../lib/letras.js";
import { buscarVideos, fmtTempo } from "../lib/videos.js";
import EscolherVideo from "./EscolherVideo.jsx";
import Mascote from "./Mascote.jsx";

// Prepara uma música conhecida (catálogo/competição): acha a letra e um vídeo
// de karaokê sozinho, e deixa trocar o vídeo se quiser.
export default function Preparar({ pedido, cantor, onPronto, onVoltar, onRessortear, rotuloVoltar = "Voltar" }) {
  const [etapa, setEtapa] = useState("buscando"); // buscando | confirmar | escolher
  const [musica, setMusica] = useState(null);
  const [video, setVideo] = useState(null);

  useEffect(() => {
    let vivo = true;
    setEtapa("buscando");
    setVideo(null);
    (async () => {
      const termo = `${pedido.musica} ${pedido.artista}`;
      let letra = null;
      try {
        letra = melhorLetra(await buscarLetras(termo), pedido.musica, pedido.artista);
      } catch (e) {
        // sem letra: segue com o vídeo
      }
      const m = {
        musica: pedido.musica,
        artista: pedido.artista,
        lrc: letra?.lrc || null,
        texto: letra?.lrc ? null : letra?.texto || null,
        duracao: letra?.duracao || null,
      };
      if (!vivo) return;
      setMusica(m);
      try {
        const videos = await buscarVideos(`${pedido.artista} ${pedido.musica} karaoke`);
        if (!vivo) return;
        const encaixa = videos.find((v) => m.lrc && m.duracao && v.duracao && Math.abs(v.duracao - m.duracao) <= 4);
        const escolhido = encaixa || videos[0];
        if (escolhido) {
          setVideo(escolhido);
          setEtapa("confirmar");
        } else setEtapa("escolher");
      } catch (e) {
        if (vivo) setEtapa("escolher"); // sem chave do YouTube: escolhe/cola o link
      }
    })();
    return () => { vivo = false; };
  }, [pedido.musica, pedido.artista]);

  if (etapa === "buscando") {
    return (
      <section className="cartao preparar">
        <div className="centro" style={{ flexDirection: "column", padding: "40px 0" }}>
          <Mascote humor="torcendo" tamanho={110} />
          <p className="preparar__musica texto-ouro">{pedido.musica}</p>
          <p className="pequeno" style={{ margin: 0 }}>{pedido.artista}</p>
          <p className="pequeno"><Loader2 size={13} className="giro" style={{ verticalAlign: -2 }} /> A Lumi tá procurando a letra e o vídeo de karaokê…</p>
        </div>
      </section>
    );
  }

  if (etapa === "escolher") {
    return (
      <EscolherVideo
        musica={musica}
        rotuloVoltar={rotuloVoltar}
        onVoltar={onVoltar}
        onEscolher={(v) => onPronto(musica, v)}
      />
    );
  }

  return (
    <>
      <button className="voltar" onClick={onVoltar}><ChevronLeft size={16} /> {rotuloVoltar}</button>
      <section className="cartao preparar">
        {cantor && <p className="rotulo" style={{ textAlign: "center", margin: "0 0 6px" }}>Agora no palco</p>}
        {cantor && <h2 className="preparar__cantor texto-ouro">{cantor}</h2>}
        <div className="preparar__grade">
          <div className="video__capa preparar__capa">
            <img src={video.thumb} alt="" />
            {video.duracao != null && <span className="video__duracao">{fmtTempo(video.duracao)}</span>}
          </div>
          <div style={{ minWidth: 0 }}>
            <p className="preparar__musica texto-ouro" style={{ textAlign: "left", margin: 0 }}>{musica.musica}</p>
            <p className="pequeno" style={{ margin: "2px 0 10px" }}>{musica.artista}</p>
            <div className="linha" style={{ gap: 6 }}>
              {musica.lrc ? <span className="selo selo--ok">letra no tempo</span> : <span className="selo">letra pelo vídeo</span>}
              <span className="selo" title={video.titulo} style={{ maxWidth: 240, overflow: "hidden", textOverflow: "ellipsis" }}>🎬 {video.canal}</span>
            </div>
            <div className="linha mt">
              <button className="botao" onClick={() => onPronto(musica, video)}><Mic size={18} /> Subir ao palco</button>
              <button className="botao botao--fantasma botao--pequeno" onClick={() => setEtapa("escolher")}><RefreshCw size={15} /> Trocar vídeo</button>
              {onRessortear && (
                <button className="botao botao--fantasma botao--pequeno" onClick={onRessortear}><Shuffle size={15} /> Sortear outra</button>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
