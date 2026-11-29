import { useEffect, useState } from "react";
import { Mic } from "lucide-react";
import Cenario from "./components/Cenario.jsx";
import { EstrelaMic } from "./components/Logo.jsx";
import Inicio from "./components/Inicio.jsx";
import EscolherVideo from "./components/EscolherVideo.jsx";
import Palco from "./components/Palco.jsx";
import Resultado from "./components/Resultado.jsx";
import { chaveMusica } from "./lib/letras.js";

const RECENTES_KEY = "palco-estrela:recentes";
const CANTOR_KEY = "palco-estrela:cantor";
const CANTORES_KEY = "palco-estrela:cantores";

function ler(k, padrao) {
  try { return JSON.parse(localStorage.getItem(k)) ?? padrao; } catch (e) { return padrao; }
}
function gravar(k, v) {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sem armazenamento */ }
}

export default function App() {
  const [tela, setTela] = useState("inicio"); // inicio | video | palco | resultado
  const [musica, setMusica] = useState(null);
  const [sessao, setSessao] = useState(null);
  const [jogador, setJogador] = useState(() => ler(CANTOR_KEY, ""));
  const [pedirNome, setPedirNome] = useState(null); // sessão aguardando nome
  const [resultado, setResultado] = useState(null);
  const [recentes, setRecentes] = useState(() => ler(RECENTES_KEY, []));
  const [versaoRanking, setVersaoRanking] = useState(0);

  useEffect(() => { window.scrollTo({ top: 0, behavior: "smooth" }); }, [tela]);

  const irParaPalco = (s, nome = jogador) => {
    if (!nome.trim()) {
      setPedirNome(s);
      return;
    }
    setSessao(s);
    setResultado(null);
    setTela("palco");
    const lista = [s, ...ler(RECENTES_KEY, []).filter((r) => !(r.chave === s.chave && r.videoId === s.videoId))].slice(0, 12);
    gravar(RECENTES_KEY, lista);
    setRecentes(lista);
  };

  const escolherVideo = (video) => {
    irParaPalco({
      musica: musica.musica,
      artista: musica.artista,
      chave: chaveMusica(musica.artista, musica.musica),
      lrc: musica.lrc,
      texto: musica.texto,
      videoId: video.id,
      tituloVideo: video.titulo,
      offset: 0,
    });
  };

  const confirmarNome = (nome) => {
    const n = nome.trim().slice(0, 40);
    setJogador(n);
    gravar(CANTOR_KEY, n);
    gravar(CANTORES_KEY, [n, ...ler(CANTORES_KEY, []).filter((x) => x.toLowerCase() !== n.toLowerCase())].slice(0, 8));
    const s = pedirNome;
    setPedirNome(null);
    irParaPalco(s, n);
  };

  const atualizarOffset = (offset) => {
    setSessao((s) => ({ ...s, offset }));
    const lista = ler(RECENTES_KEY, []).map((r) => (r.chave === sessao.chave && r.videoId === sessao.videoId ? { ...r, offset } : r));
    gravar(RECENTES_KEY, lista);
    setRecentes(lista);
  };

  return (
    <>
      <Cenario />
      <div className="app">
        <header className="topo">
          <button className="marca" onClick={() => setTela("inicio")} aria-label="Início">
            <EstrelaMic size={46} />
            <span>
              <span className="marca__nome texto-ouro" style={{ display: "block" }}>Palco Estrela</span>
              <span className="marca__sub">karaokê</span>
            </span>
          </button>
          {jogador && (
            <button className="chip" onClick={() => setPedirNome({ trocar: true })} title="Trocar cantor">
              🎤 {jogador}
            </button>
          )}
        </header>

        <main className="conteudo">
          {tela === "inicio" && (
            <Inicio
              recentes={recentes}
              versaoRanking={versaoRanking}
              onEscolherMusica={(m) => { setMusica(m); setTela("video"); }}
              onCantarDeNovo={(r) => irParaPalco(r)}
            />
          )}
          {tela === "video" && musica && (
            <EscolherVideo musica={musica} onVoltar={() => setTela("inicio")} onEscolher={escolherVideo} />
          )}
          {tela === "palco" && sessao && (
            <Palco
              sessao={sessao}
              jogador={jogador}
              onOffset={atualizarOffset}
              onVoltar={() => setTela(musica ? "video" : "inicio")}
              onFim={(r) => { setResultado(r); setTela("resultado"); }}
            />
          )}
          {tela === "resultado" && resultado && (
            <Resultado
              sessao={sessao}
              jogador={jogador}
              resultado={resultado}
              onSalvo={() => setVersaoRanking((v) => v + 1)}
              onDeNovo={() => { setResultado(null); setTela("palco"); }}
              onOutra={() => setTela("inicio")}
            />
          )}
        </main>
      </div>

      {pedirNome && (
        <ModalNome
          atual={jogador}
          trocar={!!pedirNome.trocar}
          onCancelar={() => setPedirNome(null)}
          onConfirmar={(n) => {
            if (pedirNome.trocar) {
              const nome = n.trim().slice(0, 40);
              setJogador(nome);
              gravar(CANTOR_KEY, nome);
              gravar(CANTORES_KEY, [nome, ...ler(CANTORES_KEY, []).filter((x) => x.toLowerCase() !== nome.toLowerCase())].slice(0, 8));
              setPedirNome(null);
            } else confirmarNome(n);
          }}
        />
      )}
    </>
  );
}

function ModalNome({ atual, trocar, onCancelar, onConfirmar }) {
  const [nome, setNome] = useState(trocar ? "" : atual);
  const conhecidos = ler(CANTORES_KEY, []);
  return (
    <div className="modal-fundo" onClick={onCancelar} role="dialog" aria-modal="true" aria-label="Quem vai cantar">
      <form className="modal modal--estreito" onClick={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); nome.trim() && onConfirmar(nome); }}>
        <div style={{ textAlign: "center" }}>
          <EstrelaMic size={64} />
          <h2 className="hero__titulo texto-ouro" style={{ fontSize: 40, marginTop: 8 }}>Quem vai cantar?</h2>
          <p className="pequeno">Esse nome aparece no ranking.</p>
        </div>
        <input className="campo mt" style={{ width: "100%" }} autoFocus maxLength={40} placeholder="Seu nome artístico" value={nome} onChange={(e) => setNome(e.target.value)} />
        {conhecidos.length > 0 && (
          <div className="chips mt">
            {conhecidos.map((c) => <button type="button" key={c} className={`chip ${c === nome ? "chip--ativo" : ""}`} onClick={() => setNome(c)}>{c}</button>)}
          </div>
        )}
        <button className="botao mt" style={{ width: "100%" }} disabled={!nome.trim()}>
          <Mic size={18} /> {trocar ? "Trocar cantor" : "Subir no palco"}
        </button>
      </form>
    </div>
  );
}
