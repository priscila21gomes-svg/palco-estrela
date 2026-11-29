import { useState } from "react";
import { Search, Loader2, Music2, ClipboardPaste, Headphones, Video, Sparkles, Mic, Swords, Play } from "lucide-react";
import { buscarLetras, letraManual } from "../lib/letras.js";
import { fmtTempo } from "../lib/videos.js";
import PainelRanking from "./Ranking.jsx";
import Catalogo from "./Catalogo.jsx";
import Mascote from "./Mascote.jsx";
import { DICAS_INICIO, sortear } from "../lib/frases.js";

export default function Inicio({ recentes, onEscolherMusica, onCantarDeNovo, onCatalogo, onCompeticao, competicaoAberta, onContinuarCompeticao, versaoRanking }) {
  const [termo, setTermo] = useState("");
  const [buscado, setBuscado] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [erro, setErro] = useState("");
  const [resultados, setResultados] = useState(null);
  const [dica] = useState(() => sortear(DICAS_INICIO));
  const [manual, setManual] = useState(false);
  const [dadosManual, setDadosManual] = useState({ musica: "", artista: "", texto: "" });

  const buscar = async (e) => {
    e && e.preventDefault();
    const q = termo.trim();
    if (!q) return;
    setBuscando(true);
    setErro("");
    setBuscado(q);
    try {
      setResultados(await buscarLetras(q));
    } catch (err) {
      setResultados([]);
      setErro("Não consegui buscar letras agora. Você ainda pode escolher o vídeo e seguir a letra por ele.");
    } finally {
      setBuscando(false);
    }
  };

  const semLetra = () => onEscolherMusica({ musica: buscado || termo.trim(), artista: "", lrc: null, texto: null, duracao: null });

  const usarManual = () => {
    const { musica, artista, texto } = dadosManual;
    onEscolherMusica({ musica: musica.trim(), artista: artista.trim(), duracao: null, ...letraManual(texto) });
  };

  return (
    <>
      <section className="hero">
        <h1 className="hero__titulo texto-ouro">Solte a voz!</h1>
        <div className="hero__lumi">
          <Mascote humor="feliz" tamanho={96} />
          <div className="balao balao--esquerda">{dica}</div>
        </div>
        <form className="busca" onSubmit={buscar}>
          <label className="sr" htmlFor="busca">Música ou artista</label>
          <input
            id="busca"
            className="campo"
            placeholder="Qual música você quer cantar?"
            value={termo}
            onChange={(e) => setTermo(e.target.value)}
            autoComplete="off"
          />
          <button className="botao" disabled={buscando || !termo.trim()}>
            {buscando ? <Loader2 size={18} className="giro" /> : <Search size={18} />} Buscar
          </button>
        </form>
        <div className="modos">
          <div className="modo modo--ativo">
            <span className="modo__icone"><Mic size={20} /></span>
            <b>Modo Livre</b>
            <span>Cada um canta o que quiser, quando quiser. A nota vai pro ranking.</span>
            <span className="modo__selo selo selo--ouro">você está aqui</span>
          </div>
          <button className="modo" onClick={competicaoAberta ? onContinuarCompeticao : onCompeticao}>
            <span className="modo__icone"><Swords size={20} /></span>
            <b>Modo Competição</b>
            <span>{competicaoAberta ? `"${competicaoAberta.nome}" em andamento. Toque para continuar.` : "Rodadas eliminatórias até sobrar a grande estrela da noite."}</span>
            {competicaoAberta && <span className="modo__selo selo selo--ok"><Play size={10} fill="currentColor" /> continuar</span>}
          </button>
        </div>
      </section>

      <div className="grade">
        <div className="coluna">
          {resultados && (
            <section className="cartao">
              <h2 className="cartao__titulo"><Music2 size={20} /> Escolha a música</h2>
              {erro && <p className="erro">{erro}</p>}
              {resultados.length === 0 && !erro && (
                <p className="pequeno">Não achei a letra de "{buscado}". Sem problema: os vídeos de karaokê já mostram a letra na tela.</p>
              )}
              <div className="musicas">
                {resultados.map((r) => (
                  <button key={r.id} className="musica" onClick={() => onEscolherMusica(r)}>
                    <span className="musica__icone"><Music2 size={20} /></span>
                    <span className="musica__info">
                      <span className="musica__nome" style={{ display: "block" }}>{r.musica}</span>
                      <span className="musica__artista" style={{ display: "block" }}>{r.artista}{r.album ? ` · ${r.album}` : ""}</span>
                    </span>
                    <span className="linha" style={{ gap: 6, flexShrink: 0 }}>
                      {r.lrc ? <span className="selo selo--ok">letra no tempo</span> : <span className="selo">só letra</span>}
                      <span className="selo">{fmtTempo(r.duracao)}</span>
                    </span>
                  </button>
                ))}
              </div>
              <div className="linha mt" style={{ gap: 18 }}>
                <button className="link" onClick={semLetra}><Video size={13} style={{ verticalAlign: -2 }} /> Seguir só com o vídeo (sem letra aqui)</button>
                <button className="link" onClick={() => setManual((m) => !m)}><ClipboardPaste size={13} style={{ verticalAlign: -2 }} /> Colar a letra</button>
              </div>
              {manual && (
                <div className="coluna mt" style={{ gap: 10 }}>
                  <div className="linha" style={{ flexWrap: "nowrap" }}>
                    <input className="campo campo--pequeno" placeholder="Música" value={dadosManual.musica} onChange={(e) => setDadosManual({ ...dadosManual, musica: e.target.value })} />
                    <input className="campo campo--pequeno" placeholder="Artista" value={dadosManual.artista} onChange={(e) => setDadosManual({ ...dadosManual, artista: e.target.value })} />
                  </div>
                  <textarea
                    className="area"
                    rows={6}
                    placeholder={"Cole a letra aqui. Com tempos (LRC) fica sincronizada:\n[00:12.50] Primeiro verso\n[00:16.20] Segundo verso"}
                    value={dadosManual.texto}
                    onChange={(e) => setDadosManual({ ...dadosManual, texto: e.target.value })}
                  />
                  <div>
                    <button className="botao botao--pequeno" disabled={!dadosManual.musica.trim() || !dadosManual.texto.trim()} onClick={usarManual}>Usar essa letra</button>
                  </div>
                </div>
              )}
            </section>
          )}

          {!resultados && <Catalogo onEscolher={onCatalogo} />}

          {recentes.length > 0 && (
            <section className="cartao">
              <h2 className="cartao__titulo"><Sparkles size={20} /> Cantar de novo</h2>
              <div className="recentes">
                {recentes.slice(0, 8).map((r) => (
                  <button key={`${r.chave}|${r.videoId}`} className="video" onClick={() => onCantarDeNovo(r)}>
                    <div className="video__capa">
                      <img src={`https://i.ytimg.com/vi/${r.videoId}/mqdefault.jpg`} alt="" loading="lazy" />
                    </div>
                    <div className="video__info">
                      <div className="video__titulo" style={{ minHeight: 0, WebkitLineClamp: 1 }}>{r.musica}</div>
                      <div className="video__canal">{r.artista || r.tituloVideo || " "}</div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

        </div>

        <aside className="coluna">
          <PainelRanking versao={versaoRanking} />
          <section className="cartao">
            <p className="aviso"><Headphones size={16} /> <span>Cante de <b>fone de ouvido</b>: sem ele o microfone escuta a música e a nota fica bagunçada.</span></p>
            <p className="pequeno mt" style={{ marginBottom: 0 }}>
              A nota soma <b>ritmo</b> (30%), <b>afinação</b> (50%) e <b>estabilidade</b> (20%). O áudio do microfone é analisado só no seu aparelho, nada é gravado.
            </p>
          </section>
        </aside>
      </div>
    </>
  );
}
