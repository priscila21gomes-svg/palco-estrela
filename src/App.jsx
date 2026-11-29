import { useEffect, useState } from "react";
import { Mic, Tv, Minimize2, Volume2, VolumeX } from "lucide-react";
import Cenario from "./components/Cenario.jsx";
import { EstrelaMic } from "./components/Logo.jsx";
import Inicio from "./components/Inicio.jsx";
import EscolherVideo from "./components/EscolherVideo.jsx";
import Preparar from "./components/Preparar.jsx";
import Palco from "./components/Palco.jsx";
import Resultado from "./components/Resultado.jsx";
import { ConfigCompeticao, PainelCompeticao, FimDeRodada, Campeao } from "./components/Competicao.jsx";
import { chaveMusica } from "./lib/letras.js";
import * as Comp from "./lib/competicao.js";
import { somLigado, definirSom, tocar } from "./lib/sons.js";

const RECENTES_KEY = "palco-estrela:recentes";
const CANTOR_KEY = "palco-estrela:cantor";
const CANTORES_KEY = "palco-estrela:cantores";

function ler(k, padrao) {
  try { return JSON.parse(localStorage.getItem(k)) ?? padrao; } catch (e) { return padrao; }
}
function gravar(k, v) {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sem armazenamento */ }
}
function lembrarCantores(nomes) {
  const atuais = ler(CANTORES_KEY, []);
  const novos = [...nomes, ...atuais.filter((x) => !nomes.some((n) => n.toLowerCase() === x.toLowerCase()))];
  gravar(CANTORES_KEY, novos.slice(0, 16));
}

function sessaoDe(musica, video) {
  return {
    musica: musica.musica,
    artista: musica.artista,
    chave: chaveMusica(musica.artista, musica.musica),
    lrc: musica.lrc,
    texto: musica.texto,
    videoId: video.id,
    tituloVideo: video.titulo,
    offset: 0,
  };
}

// ---------------- modo TV (tela cheia, letras grandes) ----------------
function useModoTV() {
  const [tv, setTv] = useState(false);
  useEffect(() => {
    document.documentElement.classList.toggle("tv", tv);
  }, [tv]);
  useEffect(() => {
    const aoMudar = () => {
      if (!document.fullscreenElement && !document.webkitFullscreenElement) setTv(false);
    };
    document.addEventListener("fullscreenchange", aoMudar);
    document.addEventListener("webkitfullscreenchange", aoMudar);
    return () => {
      document.removeEventListener("fullscreenchange", aoMudar);
      document.removeEventListener("webkitfullscreenchange", aoMudar);
    };
  }, []);
  const alternar = async () => {
    const el = document.documentElement;
    if (!tv) {
      setTv(true);
      try {
        if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: "hide" });
        else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      } catch (e) {
        // sem tela cheia (ex.: iPhone): fica só o layout grande
      }
    } else {
      setTv(false);
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else if (document.webkitFullscreenElement) document.webkitExitFullscreen();
      } catch (e) { /* ok */ }
    }
  };
  return [tv, alternar];
}

export default function App() {
  // telas: inicio | video | preparar | palco | resultado | comp-config | comp-painel | comp-rodada | comp-campeao
  const [tela, setTela] = useState("inicio");
  const [musica, setMusica] = useState(null); // modo livre: música vinda da busca
  const [pedido, setPedido] = useState(null); // música do catálogo/competição a preparar
  const [sessao, setSessao] = useState(null);
  const [jogador, setJogador] = useState(() => ler(CANTOR_KEY, ""));
  const [pedirNome, setPedirNome] = useState(null);
  const [resultado, setResultado] = useState(null);
  const [recentes, setRecentes] = useState(() => ler(RECENTES_KEY, []));
  const [versaoRanking, setVersaoRanking] = useState(0);
  const [comp, setComp] = useState(() => Comp.carregarCompeticao());
  const [vez, setVez] = useState(null); // apresentação da competição que está acontecendo
  const [tv, alternarTv] = useModoTV();
  const [som, setSom] = useState(somLigado);
  const alternarSom = () => {
    const novo = !som;
    setSom(novo);
    definirSom(novo);
    if (novo) tocar("palmasTimidas");
  };

  useEffect(() => { window.scrollTo({ top: 0, behavior: "smooth" }); }, [tela]);
  useEffect(() => { Comp.salvarCompeticao(comp && comp.status === "andamento" ? comp : null); }, [comp]);

  const emCompeticao = !!vez && !!comp;
  const telaDeCompeticao = tela.startsWith("comp") || emCompeticao;
  const cantorAtual = emCompeticao ? Comp.nomeDe(comp, vez.participanteId) : jogador;

  // ---------------- modo livre ----------------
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

  const salvarNome = (n) => {
    const nome = n.trim().slice(0, 40);
    setJogador(nome);
    gravar(CANTOR_KEY, nome);
    lembrarCantores([nome]);
    return nome;
  };

  const atualizarOffset = (offset) => {
    setSessao((s) => ({ ...s, offset }));
    const lista = ler(RECENTES_KEY, []).map((r) => (r.chave === sessao.chave && r.videoId === sessao.videoId ? { ...r, offset } : r));
    gravar(RECENTES_KEY, lista);
    setRecentes(lista);
  };

  // ---------------- competição ----------------
  const comecarCompeticao = (cfg) => {
    lembrarCantores(cfg.nomes);
    setComp(Comp.criarCompeticao(cfg));
    setTela("comp-painel");
  };

  const subirNaCompeticao = (apresentacao) => {
    setVez(apresentacao);
    setPedido(apresentacao.musica);
    setTela("preparar");
  };

  const fimDaApresentacao = (r) => {
    setResultado(r);
    if (emCompeticao) {
      setComp((c) => Comp.registrarResultado(c, vez.participanteId, { musica: sessao.musica, artista: sessao.artista }, r));
    }
    setTela("resultado");
  };

  const voltarAoPainel = () => {
    setVez(null);
    setTela("comp-painel");
  };

  const verResultadoDaRodada = () => {
    const fechada = Comp.fecharRodada(comp);
    setComp(fechada);
    setTela(fechada.status === "fim" ? "comp-campeao" : "comp-rodada");
  };

  const encerrarCompeticao = () => {
    setComp(null);
    setVez(null);
    setTela("inicio");
  };

  const proxima = comp && Comp.proximaApresentacao(comp);
  const acoesCompeticao = emCompeticao
    ? {
        rotulo: proxima ? `Próximo: ${Comp.nomeDe(comp, proxima.participanteId)}` : "Ver resultado da rodada",
        onContinuar: voltarAoPainel,
      }
    : null;

  const ressortearDaVez = () => {
    const novo = Comp.ressortear(comp, vez.participanteId);
    setComp(novo);
    const a = Comp.rodadaAtual(novo).apresentacoes.find((x) => x.participanteId === vez.participanteId);
    setVez(a);
    setPedido(a.musica);
  };

  return (
    <>
      <Cenario />
      <div className="app">
        <header className="topo">
          <button className="marca" onClick={() => !emCompeticao && setTela(telaDeCompeticao && comp ? "comp-painel" : "inicio")} aria-label="Início">
            <EstrelaMic size={46} />
            <span>
              <span className="marca__nome texto-ouro" style={{ display: "block" }}>Palco Estrela</span>
              <span className="marca__sub">{telaDeCompeticao ? "competição" : "karaokê"}</span>
            </span>
          </button>
          <div className="topo__acoes">
            {jogador && !telaDeCompeticao && (
              <button className="chip" onClick={() => setPedirNome({ trocar: true })} title="Trocar cantor">🎤 {jogador}</button>
            )}
            <button className={`chip botao-tv ${som ? "" : "chip--desligado"}`} onClick={alternarSom} title={som ? "Desligar sons da plateia" : "Ligar sons da plateia"} aria-pressed={som}>
              {som ? <Volume2 size={15} /> : <VolumeX size={15} />} <span>{som ? "Plateia" : "Sem plateia"}</span>
            </button>
            <button className={`chip botao-tv ${tv ? "chip--ativo" : ""}`} onClick={alternarTv} title={tv ? "Sair do modo TV" : "Modo TV: tela cheia com letras grandes"}>
              {tv ? <Minimize2 size={15} /> : <Tv size={15} />} <span>{tv ? "Sair do modo TV" : "Modo TV"}</span>
            </button>
          </div>
        </header>

        <main className="conteudo">
          {tela === "inicio" && (
            <Inicio
              recentes={recentes}
              versaoRanking={versaoRanking}
              competicaoAberta={comp && comp.status === "andamento" ? comp : null}
              onCompeticao={() => setTela("comp-config")}
              onContinuarCompeticao={() => setTela("comp-painel")}
              onEscolherMusica={(m) => { setMusica(m); setTela("video"); }}
              onCatalogo={(m) => { setVez(null); setMusica(null); setPedido({ musica: m.musica, artista: m.artista }); setTela("preparar"); }}
              onCantarDeNovo={(r) => irParaPalco(r)}
            />
          )}

          {tela === "video" && musica && (
            <EscolherVideo musica={musica} onVoltar={() => setTela("inicio")} onEscolher={(v) => irParaPalco(sessaoDe(musica, v))} />
          )}

          {tela === "preparar" && pedido && (
            <Preparar
              key={`${pedido.musica}|${pedido.artista}|${vez?.participanteId || ""}`}
              pedido={pedido}
              cantor={emCompeticao ? cantorAtual : null}
              rotuloVoltar={emCompeticao ? "Voltar à competição" : "Voltar"}
              onVoltar={() => (emCompeticao ? voltarAoPainel() : setTela("inicio"))}
              onRessortear={emCompeticao && comp.musicaModo !== "escolha" ? ressortearDaVez : null}
              onPronto={(m, v) => {
                const s = sessaoDe(m, v);
                if (emCompeticao) {
                  setSessao(s);
                  setResultado(null);
                  setTela("palco");
                } else irParaPalco(s);
              }}
            />
          )}

          {tela === "palco" && sessao && (
            <Palco
              key={`${sessao.videoId}|${vez?.participanteId || ""}`}
              sessao={sessao}
              jogador={cantorAtual}
              onOffset={atualizarOffset}
              onVoltar={() => setTela(emCompeticao || (pedido && !musica) ? "preparar" : musica ? "video" : "inicio")}
              onFim={fimDaApresentacao}
              tv={tv}
            />
          )}

          {tela === "resultado" && resultado && (
            <Resultado
              key={`${sessao.videoId}|${vez?.participanteId || ""}`}
              sessao={sessao}
              jogador={cantorAtual}
              resultado={resultado}
              competicao={acoesCompeticao}
              onSalvo={() => setVersaoRanking((v) => v + 1)}
              onDeNovo={() => { setResultado(null); setTela("palco"); }}
              onOutra={() => setTela("inicio")}
            />
          )}

          {tela === "comp-config" && (
            <ConfigCompeticao conhecidos={ler(CANTORES_KEY, [])} onComecar={comecarCompeticao} onVoltar={() => setTela("inicio")} />
          )}
          {tela === "comp-painel" && comp && (
            <PainelCompeticao
              comp={comp}
              onSubir={subirNaCompeticao}
              onRessortear={(id) => setComp(Comp.ressortear(comp, id))}
              onEncerrar={encerrarCompeticao}
              onVerResultado={verResultadoDaRodada}
            />
          )}
          {tela === "comp-rodada" && comp && (
            <FimDeRodada comp={comp} onProxima={() => { setComp(Comp.iniciarProximaRodada(comp)); setTela("comp-painel"); }} />
          )}
          {tela === "comp-campeao" && comp && (
            <Campeao
              comp={comp}
              onNova={() => { setComp(null); setTela("comp-config"); }}
              onInicio={() => { setComp(null); setTela("inicio"); }}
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
            const nome = salvarNome(n);
            const s = pedirNome;
            setPedirNome(null);
            if (!s.trocar) irParaPalco(s, nome);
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
            {conhecidos.slice(0, 10).map((c) => <button type="button" key={c} className={`chip ${c === nome ? "chip--ativo" : ""}`} onClick={() => setNome(c)}>{c}</button>)}
          </div>
        )}
        <button className="botao mt" style={{ width: "100%" }} disabled={!nome.trim()}>
          <Mic size={18} /> {trocar ? "Trocar cantor" : "Subir no palco"}
        </button>
      </form>
    </div>
  );
}
