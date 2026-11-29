import { useState, useEffect, useRef, useCallback } from "react";
import { Mic, MicOff, Play, Pause, Square, Minus, Plus, Loader2, ChevronLeft } from "lucide-react";
import { parseLRC } from "../lib/letras.js";
import { carregarApiYouTube, ERROS_YT } from "../lib/youtube.js";
import { detectarFrequencia, filtrarVoz, rms, freqParaMidi, nomeDaNota } from "../lib/pitch.js";
import { Pontuador, feedbackLinha } from "../lib/pontuacao.js";
import { Equalizador } from "./Logo.jsx";
import Mascote from "./Mascote.jsx";

const INTERVALO_ANALISE_MS = 40;
const SENS_KEY = "palco-estrela:sensibilidade";
const MIC_KEY = "palco-estrela:microfone";
const ECO_KEY = "palco-estrela:cancelar-eco";
const LETRA_KEY = "palco-estrela:letra-app"; // mostrar | esconder | (vazio = automático)
// multiplica o limite de "tem voz": alta = capta voz mais baixa
const SENSIBILIDADES = { baixa: 1.8, normal: 1, alta: 0.5 };
// nível do microfone em escala de decibéis (-60 dB → 0, -10 dB → 1)
const nivelDb = (r) => Math.max(0, Math.min(1, (20 * Math.log10(r + 1e-9) + 60) / 50));
function lerLocal(k, padrao) {
  try { return localStorage.getItem(k) || padrao; } catch (e) { return padrao; }
}
function gravarLocal(k, v) {
  try { localStorage.setItem(k, v); } catch (e) { /* ok */ }
}
const HISTORICO_TRILHA_S = 6;

function linhaAtual(linhas, t) {
  let idx = -1;
  for (let i = 0; i < linhas.length; i++) {
    if (linhas[i].inicio <= t) idx = i;
    else break;
  }
  if (idx >= 0 && t >= linhas[idx].fim) return -1; // intervalo
  return idx;
}

export default function Palco({ sessao, jogador, onOffset, onVoltar, onFim, rotuloVoltar = "Trocar vídeo", tv = false }) {
  const linhas = useRef(parseLRC(sessao.lrc)).current;
  const sincronizada = linhas.length > 0;

  const caixaPlayer = useRef(null);
  const player = useRef(null);
  const tempoRef = useRef({ valor: 0, em: 0, tocando: false, duracao: 0 });
  const offsetRef = useRef(sessao.offset || 0);
  const pontuador = useRef(null);
  const audio = useRef(null);
  const pisoRuido = useRef(0.002);
  const ultimaVoz = useRef(0);
  const inicioSemVoz = useRef(0);
  const sensRef = useRef(lerLocal(SENS_KEY, "normal"));
  const trilha = useRef([]);
  const canvasRef = useRef(null);
  const terminou = useRef(false);
  const linhaAnterior = useRef(-1);

  const [pronto, setPronto] = useState(false);
  const [erroVideo, setErroVideo] = useState("");
  const [mic, setMic] = useState("desligado"); // desligado | pedindo | ligado | negado
  const [nivel, setNivel] = useState(0);
  const [limiarVisual, setLimiarVisual] = useState(0);
  const [ouvindo, setOuvindo] = useState(false);
  const [semVozHaTempo, setSemVozHaTempo] = useState(false);
  const [sens, setSensState] = useState(sensRef.current);
  const [microfones, setMicrofones] = useState([]);
  const [micId, setMicId] = useState(() => lerLocal(MIC_KEY, ""));
  const setSens = (v) => { sensRef.current = v; setSensState(v); gravarLocal(SENS_KEY, v); };
  // cancelamento de eco: desligado por padrão. Com música tocando sem parar (TV,
  // caixa de som) ele costuma abafar o microfone inteiro, voz junto.
  const [eco, setEco] = useState(() => lerLocal(ECO_KEY, "off") === "on");
  const ecoRef = useRef(eco);
  const [nomeMic, setNomeMic] = useState("");
  const [estado, setEstado] = useState("parado"); // parado | tocando | pausado
  const [vivo, setVivo] = useState({ t: 0, nota: null, cents: 0, linha: -1 });
  const [elogio, setElogio] = useState(null);
  const [offset, setOffsetState] = useState(sessao.offset || 0);
  // letra do app: o vídeo de karaokê já mostra a letra, então no modo TV ela some
  // por padrão (a pontuação continua usando o tempo da letra mesmo escondida)
  const [prefLetra, setPrefLetra] = useState(() => lerLocal(LETRA_KEY, ""));
  const temLetraNoApp = sincronizada || !!sessao.texto;
  const mostrarLetra = temLetraNoApp && (prefLetra ? prefLetra === "mostrar" : !tv);
  const alternarLetra = () => {
    const novo = mostrarLetra ? "esconder" : "mostrar";
    setPrefLetra(novo);
    gravarLocal(LETRA_KEY, novo);
  };

  const setOffset = (v) => {
    const r = Math.round(v * 10) / 10;
    offsetRef.current = r;
    setOffsetState(r);
    onOffset(r);
  };

  const finalizar = useCallback(() => {
    if (terminou.current) return;
    terminou.current = true;
    try { player.current && player.current.pauseVideo(); } catch (e) { /* ok */ }
    onFim(pontuador.current.resultado());
  }, [onFim]);
  const finalizarRef = useRef(finalizar);
  finalizarRef.current = finalizar;

  // ---------- player do YouTube ----------
  useEffect(() => {
    let destruido = false;
    pontuador.current = new Pontuador(linhas);
    terminou.current = false;
    carregarApiYouTube()
      .then((YT) => {
        if (destruido) return;
        const alvo = document.createElement("div");
        caixaPlayer.current.appendChild(alvo);
        player.current = new YT.Player(alvo, {
          videoId: sessao.videoId,
          width: "100%",
          height: "100%",
          playerVars: { playsinline: 1, rel: 0, modestbranding: 1, controls: 1 },
          events: {
            onReady: () => !destruido && setPronto(true),
            onError: (e) => setErroVideo(ERROS_YT[e.data] || "Não foi possível tocar esse vídeo."),
            onStateChange: (e) => {
              const S = YT.PlayerState;
              const tr = tempoRef.current;
              tr.valor = player.current.getCurrentTime();
              tr.em = performance.now();
              tr.duracao = player.current.getDuration();
              tr.tocando = e.data === S.PLAYING;
              if (e.data === S.PLAYING) setEstado("tocando");
              else if (e.data === S.PAUSED) setEstado("pausado");
              else if (e.data === S.ENDED) finalizarRef.current();
            },
          },
        });
      })
      .catch((e) => setErroVideo(e.message));
    return () => {
      destruido = true;
      try { player.current && player.current.destroy(); } catch (e) { /* já removido */ }
      player.current = null;
      if (caixaPlayer.current) caixaPlayer.current.innerHTML = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessao.videoId]);

  // desliga o microfone ao sair
  useEffect(() => () => {
    const a = audio.current;
    if (a) {
      a.stream.getTracks().forEach((t) => t.stop());
      a.ctx.close().catch(() => {});
    }
    audio.current = null;
  }, []);

  // tempo do vídeo, interpolado entre as atualizações do player
  const tempoVideo = () => {
    const p = player.current;
    const tr = tempoRef.current;
    if (p && p.getCurrentTime) {
      const t = p.getCurrentTime();
      if (t !== tr.valor) { tr.valor = t; tr.em = performance.now(); }
    }
    if (!tr.tocando) return tr.valor;
    return tr.valor + Math.min(1, (performance.now() - tr.em) / 1000);
  };

  // ---------- microfone ----------
  const desligarMic = () => {
    const a = audio.current;
    if (a) {
      a.stream.getTracks().forEach((t) => t.stop());
      a.ctx.close().catch(() => {});
    }
    audio.current = null;
  };

  const ligarMic = async (dispositivo = micId, cancelarEco = ecoRef.current) => {
    setMic("pedindo");
    // o AudioContext é criado ainda dentro do toque (exigência do iPhone/Safari)
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    ctx.resume().catch(() => {});
    try {
      const audioCfg = {
        // o ganho automático deixa o microfone embutido (baixinho) com volume útil
        echoCancellation: cancelarEco,
        noiseSuppression: false,
        autoGainControl: true,
      };
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: dispositivo ? { ...audioCfg, deviceId: { exact: dispositivo } } : audioCfg });
      } catch (e) {
        if (!dispositivo) throw e;
        stream = await navigator.mediaDevices.getUserMedia({ audio: audioCfg }); // microfone salvo sumiu
      }
      await ctx.resume();
      desligarMic();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      ctx.createMediaStreamSource(stream).connect(analyser);
      audio.current = { ctx, stream, analyser, buf: new Float32Array(analyser.fftSize) };
      pisoRuido.current = 0.002;
      setNomeMic(stream.getAudioTracks()[0]?.label || "");
      ultimaVoz.current = 0;
      inicioSemVoz.current = performance.now();
      setMic("ligado");
      try {
        const lista = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === "audioinput");
        setMicrofones(lista);
        const atual = stream.getAudioTracks()[0]?.getSettings?.().deviceId;
        if (atual) setMicId(atual);
      } catch (e) { /* lista de microfones indisponível */ }
    } catch (e) {
      ctx.close().catch(() => {});
      setMic("negado");
    }
  };

  const trocarMicrofone = (id) => {
    setMicId(id);
    gravarLocal(MIC_KEY, id);
    ligarMic(id);
  };

  const alternarEco = () => {
    const novo = !ecoRef.current;
    ecoRef.current = novo;
    setEco(novo);
    gravarLocal(ECO_KEY, novo ? "on" : "off");
    if (mic === "ligado") ligarMic(micId, novo);
  };

  // ---------- análise da voz (25x por segundo) ----------
  useEffect(() => {
    if (mic !== "ligado") return;
    let ultimo = performance.now();
    let ultimoRender = 0;
    const id = setInterval(() => {
      const a = audio.current;
      if (!a) return;
      const agora = performance.now();
      const dt = (agora - ultimo) / 1000;
      ultimo = agora;

      a.analyser.getFloatTimeDomainData(a.buf);
      const r = rms(a.buf);
      // piso de ruído adaptativo: desce rápido, sobe devagar
      const piso = pisoRuido.current;
      pisoRuido.current = r < piso ? piso + (r - piso) * 0.2 : piso + (r - piso) * 0.003;
      const limiar = Math.max(0.0025, pisoRuido.current * 2.5) * SENSIBILIDADES[sensRef.current];
      let vozAtiva = r > limiar;

      let midi = null;
      if (vozAtiva) {
        const f = detectarFrequencia(filtrarVoz(a.buf, a.ctx.sampleRate), a.ctx.sampleRate);
        if (f && f.clareza > 0.6) midi = freqParaMidi(f.freq);
      }
      if (vozAtiva) ultimaVoz.current = agora;

      const tLetra = tempoVideo() - offsetRef.current;
      const tocando = tempoRef.current.tocando && !terminou.current;
      if (tocando) pontuador.current.registrar(tLetra, dt, vozAtiva, midi);

      trilha.current.push({ t: agora, midi });
      const corte = agora - HISTORICO_TRILHA_S * 1000;
      while (trilha.current.length && trilha.current[0].t < corte) trilha.current.shift();

      if (agora - ultimoRender > 80) {
        ultimoRender = agora;
        const idx = sincronizada ? linhaAtual(linhas, tLetra) : -1;
        if (tocando && idx !== linhaAnterior.current) {
          const fb = feedbackLinha(pontuador.current.notaDaLinha(linhaAnterior.current));
          if (fb) setElogio({ texto: fb, id: agora });
          linhaAnterior.current = idx;
        }
        setNivel(nivelDb(r));
        setLimiarVisual(nivelDb(limiar));
        setOuvindo(agora - ultimaVoz.current < 1200);
        if (agora - ultimaVoz.current < 1200) inicioSemVoz.current = agora;
        setSemVozHaTempo(tempoRef.current.tocando && agora - inicioSemVoz.current > 8000);
        setVivo({ t: tLetra, nota: midi, cents: midi == null ? 0 : Math.round((midi - Math.round(midi)) * 100), linha: idx });
      }
    }, INTERVALO_ANALISE_MS);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mic]);

  useEffect(() => {
    if (!elogio) return;
    const id = setTimeout(() => setElogio(null), 1400);
    return () => clearTimeout(id);
  }, [elogio]);

  // ---------- trilha de afinação ----------
  useEffect(() => {
    let raf;
    const desenhar = () => {
      raf = requestAnimationFrame(desenhar);
      const cv = canvasRef.current;
      if (!cv) return;
      const dpr = window.devicePixelRatio || 1;
      const w = cv.clientWidth, h = cv.clientHeight;
      if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      const g = cv.getContext("2d");
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);

      const pts = trilha.current;
      const notas = pts.filter((p) => p.midi != null).map((p) => p.midi);
      const centro = notas.length ? notas.slice().sort((a, b) => a - b)[Math.floor(notas.length / 2)] : 60;
      const faixa = 12;
      const y = (m) => h / 2 - ((m - centro) / faixa) * (h / 2);

      for (let n = Math.ceil(centro - faixa); n <= centro + faixa; n++) {
        g.strokeStyle = n % 12 === 0 ? "rgba(242,184,47,.25)" : "rgba(255,255,255,.06)";
        g.lineWidth = 1;
        g.beginPath(); g.moveTo(0, y(n)); g.lineTo(w, y(n)); g.stroke();
      }

      const agora = performance.now();
      const x = (t) => w - ((agora - t) / (HISTORICO_TRILHA_S * 1000)) * w;
      g.lineCap = "round";
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        if (a.midi == null || b.midi == null || Math.abs(a.midi - b.midi) > 2) continue;
        const desvio = Math.abs(b.midi - Math.round(b.midi));
        g.strokeStyle = desvio < 0.12 ? "#8FD19E" : desvio < 0.28 ? "#F0C35A" : "#F08A72";
        g.shadowColor = g.strokeStyle;
        g.shadowBlur = 8;
        g.lineWidth = 4;
        g.beginPath(); g.moveTo(x(a.t), y(a.midi)); g.lineTo(x(b.t), y(b.midi)); g.stroke();
      }
      g.shadowBlur = 0;
    };
    desenhar();
    return () => cancelAnimationFrame(raf);
  }, []);

  // atalhos (úteis no modo TV, com teclado/controle): espaço = tocar/pausar, M = microfone
  useEffect(() => {
    const tecla = (e) => {
      if (e.target.closest && e.target.closest("input, textarea, button")) return;
      if (e.code === "Space") {
        e.preventDefault();
        if (mic !== "ligado") { ligarMic(); return; }
        if (tempoRef.current.tocando) player.current?.pauseVideo();
        else tocar();
      } else if (e.key === "m" || e.key === "M") {
        if (mic !== "ligado") ligarMic();
      }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  });

  const tocar = () => {
    // direto no clique: navegadores exigem gesto do usuário para tocar com som
    try { player.current.playVideo(); } catch (e) { /* carregando */ }
  };
  const sincronizarAgora = () => {
    const prim = linhas.find((l) => l.texto.trim());
    if (prim) setOffset(tempoVideo() - prim.inicio);
  };

  const parcial = pontuador.current ? pontuador.current.resultado().pontos : 0;
  const primeiroVerso = linhas.find((l) => l.texto.trim());
  const mostrarSync = sincronizada && primeiroVerso && vivo.t < primeiroVerso.inicio + 15;
  const corCents = Math.abs(vivo.cents) < 12 ? "var(--ok)" : Math.abs(vivo.cents) < 28 ? "var(--warn)" : "var(--bad)";

  return (
    <div className="coluna">
      <div className="linha entre">
        <button className="voltar" onClick={onVoltar}><ChevronLeft size={16} /> {rotuloVoltar}</button>
        <span className="pequeno">
          <b style={{ color: "var(--text)" }}>{sessao.musica}</b>{sessao.artista ? ` · ${sessao.artista}` : ""} · 🎤 {jogador}
        </span>
      </div>

      <div className={`palco ${mostrarLetra ? "" : "palco--sem-letra"}`}>
        <div className="palco__topo">
          <div className="palco__video">
            <div ref={caixaPlayer} />
            {!mostrarLetra && elogio && <span key={elogio.id} className="elogio elogio--video">{elogio.texto}</span>}
            {!pronto && !erroVideo && <div className="palco__sobreposto"><Loader2 className="giro" /></div>}
            {erroVideo && (
              <div className="palco__sobreposto">
                <p>{erroVideo}</p>
                <button className="botao botao--pequeno" onClick={onVoltar}>Escolher outro vídeo</button>
              </div>
            )}
          </div>

          <div className="painel-voz">
            <div className="linha entre" style={{ alignItems: "flex-end" }}>
              <div>
                <div className="rotulo">Pontos</div>
                <div className="placar texto-ouro">{parcial}</div>
              </div>
              <Mascote
                className="painel-voz__lumi"
                tamanho={64}
                humor={semVozHaTempo ? "chocada" : vivo.nota != null && Math.abs(vivo.cents) < 15 ? "arrasou" : ouvindo ? "ouvindo" : "feliz"}
              />
              <div style={{ textAlign: "right" }}>
                <div className="rotulo">Sua nota</div>
                <div className="nota-atual">{vivo.nota != null ? nomeDaNota(vivo.nota) : "—"}</div>
                <div style={{ fontSize: 12, color: corCents, minHeight: 18 }}>
                  {vivo.nota != null ? (Math.abs(vivo.cents) < 12 ? "afinado" : vivo.cents > 0 ? "um pouco alto" : "um pouco baixo") : ""}
                </div>
              </div>
            </div>
            <canvas ref={canvasRef} className="trilha" aria-label="Trilha de afinação" />
            <div className="linha" style={{ flexWrap: "nowrap" }}>
              <Mic size={14} color="var(--muted)" />
              <div className="medidor" title="Volume do microfone (a marquinha é o mínimo para contar como voz)">
                <div style={{ width: `${nivel * 100}%`, background: ouvindo ? undefined : "rgba(255,255,255,.35)" }} />
                {mic === "ligado" && <span className="medidor__limiar" style={{ left: `${limiarVisual * 100}%` }} />}
              </div>
            </div>
          </div>
        </div>

        {mostrarLetra && (
          <div className="letra">
            {elogio && <div key={elogio.id} className="elogio">{elogio.texto}</div>}
            {sincronizada ? (
              <LetraSincronizada linhas={linhas} t={vivo.t} idx={vivo.linha} />
            ) : (
              <LetraLivre texto={sessao.texto} progresso={tempoRef.current.duracao ? vivo.t / tempoRef.current.duracao : 0} />
            )}
          </div>
        )}
      </div>

      <p className="palco-dica">Atalhos: <b>espaço</b> ativa o microfone / toca / pausa · <b>Esc</b> sai da tela cheia</p>

      <section className="cartao">
        {mic !== "ligado" ? (
          <div className="controles">
            <button className="botao" onClick={() => ligarMic()} disabled={mic === "pedindo"}>
              {mic === "pedindo" ? <Loader2 size={18} className="giro" /> : <Mic size={18} />} 1 · Ativar microfone
            </button>
            <p className="pequeno" style={{ flex: "1 1 240px", margin: 0, color: mic === "negado" ? "var(--bad)" : undefined }}>
              {mic === "negado"
                ? "Não consegui acessar o microfone. Libere nas permissões do navegador (cadeado ao lado do endereço) e tente de novo."
                : "O navegador vai pedir permissão. O áudio é analisado só aqui, nada é gravado."}
            </p>
          </div>
        ) : (
          <>
            <div className="controles">
              {estado !== "tocando" ? (
                <button className="botao" onClick={tocar} disabled={!pronto || !!erroVideo}>
                  <Play size={18} fill="currentColor" /> {estado === "parado" ? "2 · Começar o show" : "Continuar"}
                </button>
              ) : (
                <button className="botao botao--fantasma" onClick={() => player.current.pauseVideo()}><Pause size={16} /> Pausar</button>
              )}
              <button className="botao botao--fantasma" onClick={finalizar} disabled={estado === "parado"}>
                <Square size={14} /> Terminar e ver nota
              </button>
              <span className={`selo ${ouvindo ? "selo--ok" : ""}`} style={{ marginLeft: "auto" }}>
                {ouvindo ? <><Equalizador /> Estou te ouvindo ✓</> : "🎤 Cante um pouquinho pra testar"}
              </span>
            </div>
            {semVozHaTempo && (
              <p className="aviso" style={{ margin: "12px 0 0", color: "var(--warn)" }}>
                <MicOff size={16} />
                <span>
                  Não estou ouvindo sua voz.{" "}
                  {eco
                    ? <>Desligue o <b>Cancelar eco</b> abaixo (com música alta ele abafa a voz) e tente de novo.</>
                    : <>Cante mais perto do {nomeMic ? <b>{nomeMic}</b> : "microfone"}, use <b>sensibilidade alta</b> ou escolha outro microfone abaixo.</>}
                </span>
              </p>
            )}
            <div className="controles">
              <span className="pequeno">Sensibilidade do microfone:</span>
              <div className="chips">
                {Object.keys(SENSIBILIDADES).map((k) => (
                  <button key={k} className={`chip ${sens === k ? "chip--ativo" : ""}`} onClick={() => setSens(k)}>{k}</button>
                ))}
              </div>
              <button className={`chip ${eco ? "chip--ativo" : ""}`} onClick={alternarEco} title="Liga se a música estiver vazando no microfone (aparece nota sem ninguém cantar). Com música alta, pode abafar a voz.">
                Cancelar eco: {eco ? "ligado" : "desligado"}
              </button>
              {microfones.length > 1 && (
                <select className="campo campo--pequeno seletor" value={micId} onChange={(e) => trocarMicrofone(e.target.value)} aria-label="Microfone">
                  {microfones.map((d, i) => <option key={d.deviceId || i} value={d.deviceId}>{d.label || `Microfone ${i + 1}`}</option>)}
                </select>
              )}
            </div>
            {nomeMic && <p className="pequeno" style={{ margin: "8px 0 0" }}>🎙️ Microfone em uso: <b style={{ color: "var(--text)" }}>{nomeMic}</b></p>}
            {temLetraNoApp && (
              <div className="controles">
                <button className={`chip ${mostrarLetra ? "chip--ativo" : ""}`} onClick={alternarLetra} title="O vídeo de karaokê já mostra a letra; a do app é opcional">
                  Letra do app: {mostrarLetra ? "mostrando" : "escondida"}
                </button>
                {sincronizada && (
                  <>
                    <span className="pequeno">Letra adiantada ou atrasada?</span>
                    <button className="ajuste" onClick={() => setOffset(offset - 0.5)} title="Letra aparece mais cedo" aria-label="Letra mais cedo"><Minus size={14} /></button>
                    <span className="pequeno" style={{ width: 52, textAlign: "center", color: "var(--text)" }}>{offset > 0 ? "+" : ""}{offset.toFixed(1)}s</span>
                    <button className="ajuste" onClick={() => setOffset(offset + 0.5)} title="Letra aparece mais tarde" aria-label="Letra mais tarde"><Plus size={14} /></button>
                    {mostrarSync && estado === "tocando" && (
                      <button className="chip chip--ativo" onClick={sincronizarAgora}>Toque quando começar o 1º verso</button>
                    )}
                  </>
                )}
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

function LetraSincronizada({ linhas, t, idx }) {
  let base = idx;
  if (base < 0) {
    base = linhas.findIndex((l) => l.inicio > t);
    if (base < 0) return <p className="letra__espera">♪ fim ♪</p>;
  }
  const atual = idx >= 0 ? linhas[idx] : null;
  const progresso = atual ? Math.max(0, Math.min(1, (t - atual.inicio) / Math.max(0.5, atual.fim - atual.inicio))) : 0;
  const anterior = idx > 0 ? linhas[idx - 1] : null;
  const inicio = atual ? idx + 1 : base;
  const proximas = linhas.slice(inicio, inicio + 2);
  const faltam = !atual && linhas[base] ? linhas[base].inicio - t : null;
  const p = `${progresso * 100}%`;

  return (
    <>
      <p className="letra__anterior">{anterior?.texto || " "}</p>
      {atual ? (
        <p className="letra__atual" style={{ backgroundImage: `linear-gradient(90deg, #FFE08A ${p}, #F2B82F ${p}, #fff ${p})` }}>
          {atual.texto || "♪"}
        </p>
      ) : (
        <p className="letra__espera">{faltam != null && faltam < 3.5 ? "●".repeat(Math.max(1, Math.ceil(faltam))) : "♪ ♪ ♪"}</p>
      )}
      {proximas.map((l, i) => (
        <p key={i} className={i === 0 ? "letra__proxima" : "letra__depois"}>{l.texto || "♪"}</p>
      ))}
    </>
  );
}

function LetraLivre({ texto, progresso }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = Math.max(0, progresso * (el.scrollHeight - el.clientHeight));
  }, [progresso]);
  return <div ref={ref} className="letra__livre">{texto}</div>;
}
