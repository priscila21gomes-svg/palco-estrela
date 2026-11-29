import { useEffect, useRef, useState } from "react";
import { Swords, UserPlus, X, Play, Crown, ChevronLeft, Check, Shuffle, Music2, Trophy, Flag } from "lucide-react";
import {
  MODOS_MUSICA, funil, ativos, rodadaAtual, nomeDe, proximaApresentacao, classificacaoDaRodada, podio,
} from "../lib/competicao.js";
import Catalogo from "./Catalogo.jsx";
import { GENEROS } from "../lib/catalogo.js";
import { EstrelaGrande } from "./Logo.jsx";
import Mascote from "./Mascote.jsx";
import { FRASES_ELIMINACAO, FRASES_CAMPEAO, sortear } from "../lib/frases.js";
import { tocar } from "../lib/sons.js";

const MIN = 2;
const MAX = 20;

// ------------------------------------------------------------------
// Configuração
// ------------------------------------------------------------------

export function ConfigCompeticao({ conhecidos, onComecar, onVoltar }) {
  const [nome, setNome] = useState("");
  const [nomes, setNomes] = useState([]);
  const [novo, setNovo] = useState("");
  const [modo, setModo] = useState("sorteio");
  const [genero, setGenero] = useState("todas");

  const adicionar = (n) => {
    const v = n.trim().slice(0, 40);
    if (!v || nomes.length >= MAX || nomes.some((x) => x.toLowerCase() === v.toLowerCase())) return;
    setNomes([...nomes, v]);
    setNovo("");
  };
  const etapas = funil(Math.max(nomes.length, 2));
  const sugestoes = conhecidos.filter((c) => !nomes.some((n) => n.toLowerCase() === c.toLowerCase()));

  return (
    <>
      <button className="voltar" onClick={onVoltar}><ChevronLeft size={16} /> Início</button>
      <section className="hero" style={{ paddingTop: 8 }}>
        <h1 className="hero__titulo texto-ouro" style={{ fontSize: "clamp(44px, 7vw, 80px)" }}>Modo Competição</h1>
        <p className="hero__sub">A cada rodada todo mundo canta e a metade com menos pontos sai. Na grande final, só dois. Quem vence leva a coroa!</p>
      </section>

      <div className="grade">
        <div className="coluna">
          <section className="cartao">
            <h2 className="cartao__titulo"><UserPlus size={20} /> Quem vai competir?</h2>
            <form className="busca busca--compacta" onSubmit={(e) => { e.preventDefault(); adicionar(novo); }}>
              <input className="campo campo--pequeno" placeholder="Nome do participante" maxLength={40} value={novo} onChange={(e) => setNovo(e.target.value)} aria-label="Nome do participante" />
              <button className="botao botao--pequeno" disabled={!novo.trim() || nomes.length >= MAX}><UserPlus size={15} /> Adicionar</button>
            </form>
            {sugestoes.length > 0 && (
              <div className="chips mt">
                {sugestoes.slice(0, 8).map((c) => <button key={c} className="chip" onClick={() => adicionar(c)}>+ {c}</button>)}
              </div>
            )}
            <div className="participantes mt">
              {nomes.length === 0 && <p className="pequeno" style={{ margin: 0 }}>Adicione pelo menos 2 pessoas.</p>}
              {nomes.map((n, i) => (
                <span key={n} className="participante">
                  <span className="participante__num">{i + 1}</span> {n}
                  <button onClick={() => setNomes(nomes.filter((x) => x !== n))} aria-label={`Remover ${n}`}><X size={14} /></button>
                </span>
              ))}
            </div>
          </section>

          <section className="cartao">
            <h2 className="cartao__titulo"><Music2 size={20} /> Como escolher as músicas?</h2>
            <div className="opcoes">
              {Object.entries(MODOS_MUSICA).map(([id, m]) => (
                <button key={id} className={`opcao ${modo === id ? "opcao--ativa" : ""}`} onClick={() => setModo(id)} aria-pressed={modo === id}>
                  <span className="opcao__check">{modo === id && <Check size={14} />}</span>
                  <b>{m.titulo}</b>
                  <span>{m.desc}</span>
                </button>
              ))}
            </div>
            {modo !== "escolha" && (
              <>
                <p className="pequeno" style={{ margin: "16px 0 8px" }}>Sortear músicas de:</p>
                <div className="chips">
                  {GENEROS.map((g) => (
                    <button key={g.id} className={`chip ${genero === g.id ? "chip--ativo" : ""}`} onClick={() => setGenero(g.id)}>{g.rotulo}</button>
                  ))}
                </div>
              </>
            )}
          </section>
        </div>

        <aside className="coluna">
          <section className="cartao">
            <h2 className="cartao__titulo"><Swords size={20} /> O funil</h2>
            <Funil etapas={etapas} />
            <p className="pequeno mt" style={{ marginBottom: 0 }}>
              {nomes.length < MIN
                ? "Com mais gente, mais rodadas."
                : `${etapas.length} rodada${etapas.length > 1 ? "s" : ""}: ${etapas.join(" → ")} → 🏆`}
            </p>
          </section>
          <section className="cartao">
            <label className="rotulo" htmlFor="nome-comp">Nome da competição (opcional)</label>
            <input id="nome-comp" className="campo campo--pequeno mt" style={{ width: "100%" }} placeholder="Ex.: Karaokê de sábado" value={nome} onChange={(e) => setNome(e.target.value)} />
            <button className="botao mt" style={{ width: "100%" }} disabled={nomes.length < MIN} onClick={() => onComecar({ nome, nomes, musicaModo: modo, genero })}>
              <Flag size={18} /> Começar competição
            </button>
          </section>
        </aside>
      </div>
    </>
  );
}

function Funil({ etapas, atual = -1 }) {
  const max = etapas[0];
  return (
    <div className="funil">
      {etapas.map((n, i) => (
        <div key={i} className={`funil__etapa ${i === atual ? "funil__etapa--atual" : ""} ${i < atual ? "funil__etapa--feita" : ""}`}>
          <div className="funil__barra" style={{ width: `${30 + (70 * n) / max}%` }}>
            <b>{n}</b> {i === etapas.length - 1 && n === 2 ? "GRANDE FINAL" : `Rodada ${i + 1}`}
          </div>
        </div>
      ))}
      <div className="funil__etapa"><div className="funil__trofeu"><Crown size={18} /> Campeão</div></div>
    </div>
  );
}

// ------------------------------------------------------------------
// Painel da rodada
// ------------------------------------------------------------------

export function PainelCompeticao({ comp, onSubir, onRessortear, onEncerrar, onVerResultado }) {
  const r = rodadaAtual(comp);
  const prox = proximaApresentacao(comp);
  const [escolhendo, setEscolhendo] = useState(false);
  const etapas = funil(comp.participantes.length);
  const eliminadosAte = comp.participantes.filter((p) => p.eliminadoNaRodada != null);

  return (
    <>
      <div className="linha entre">
        <span className="pequeno">{comp.nome}</span>
        <button className="link" onClick={() => { if (confirm("Encerrar a competição? O progresso será perdido.")) onEncerrar(); }}>Encerrar competição</button>
      </div>
      <section className="hero" style={{ paddingTop: 8, paddingBottom: 16 }}>
        <p className="rotulo">{ativos(comp).length} na disputa</p>
        <h1 className="hero__titulo texto-ouro" style={{ fontSize: "clamp(48px, 8vw, 92px)" }}>{r.final ? "Grande Final" : `Rodada ${r.numero}`}</h1>
        {!r.final && <p className="hero__sub">No fim desta rodada, {Math.floor(r.apresentacoes.length / 2)} {Math.floor(r.apresentacoes.length / 2) === 1 ? "pessoa sai" : "pessoas saem"}.</p>}
        {r.final && <p className="hero__sub">Quem fizer mais pontos leva a coroa! 👑</p>}
      </section>

      <div className="grade">
        <div className="coluna">
          {prox ? (
            <section className="cartao vez">
              <p className="rotulo" style={{ margin: 0 }}>Na vez</p>
              <h2 className="vez__nome texto-ouro">{nomeDe(comp, prox.participanteId)}</h2>
              {prox.musica ? (
                <>
                  <p className="vez__musica">{prox.musica.musica} <span>· {prox.musica.artista}</span></p>
                  <div className="linha" style={{ justifyContent: "center" }}>
                    <button className="botao" onClick={() => onSubir(prox)}><Play size={18} fill="currentColor" /> Subir ao palco</button>
                    <button className="botao botao--fantasma botao--pequeno" onClick={() => onRessortear(prox.participanteId)}>
                      <Shuffle size={15} /> {comp.musicaModo === "mesma" ? "Sortear outra para a rodada" : "Sortear outra"}
                    </button>
                  </div>
                </>
              ) : escolhendo ? null : (
                <button className="botao" onClick={() => setEscolhendo(true)}><Music2 size={18} /> Escolher a música</button>
              )}
            </section>
          ) : (
            <section className="cartao vez">
              <h2 className="vez__nome texto-ouro">Todos cantaram!</h2>
              <button className="botao" onClick={onVerResultado}><Trophy size={18} /> {r.final ? "Revelar o campeão" : "Ver quem continua"}</button>
            </section>
          )}

          {prox && !prox.musica && escolhendo && (
            <>
              <Catalogo titulo={`Música de ${nomeDe(comp, prox.participanteId)}`} compacto onEscolher={(m) => { setEscolhendo(false); onSubir({ ...prox, musica: { musica: m.musica, artista: m.artista } }); }} />
              <OutraMusica onEscolher={(m) => { setEscolhendo(false); onSubir({ ...prox, musica: m }); }} />
            </>
          )}

          <section className="cartao">
            <h2 className="cartao__titulo"><Swords size={20} /> Ordem da rodada</h2>
            <ol className="ranking">
              {r.apresentacoes.map((a, i) => {
                const vez = prox && a.participanteId === prox.participanteId;
                return (
                  <li key={a.participanteId} className={`ranking__item ${vez ? "ranking__item--eu" : ""}`}>
                    <span className="ranking__pos">{a.resultado ? "✓" : vez ? "🎤" : `${i + 1}º`}</span>
                    <span className="ranking__nome">
                      <b>{nomeDe(comp, a.participanteId)}</b>
                      <small>{a.musica ? `${a.musica.musica} · ${a.musica.artista}` : "escolhe na hora"}</small>
                    </span>
                    <span className="ranking__pontos">{a.resultado ? a.resultado.pontos : vez ? "agora" : "–"}</span>
                  </li>
                );
              })}
            </ol>
          </section>
        </div>

        <aside className="coluna">
          <section className="cartao">
            <h2 className="cartao__titulo"><Swords size={20} /> O funil</h2>
            <Funil etapas={etapas} atual={r.numero - 1} />
          </section>
          {eliminadosAte.length > 0 && (
            <section className="cartao">
              <h2 className="cartao__titulo">Já se despediram</h2>
              <div className="chips">
                {eliminadosAte.map((p) => <span key={p.id} className="chip" style={{ textDecoration: "line-through", opacity: 0.7 }}>{p.nome}</span>)}
              </div>
            </section>
          )}
        </aside>
      </div>
    </>
  );
}

function OutraMusica({ onEscolher }) {
  const [musica, setMusica] = useState("");
  const [artista, setArtista] = useState("");
  return (
    <section className="cartao">
      <h2 className="cartao__titulo"><Music2 size={20} /> Outra música</h2>
      <form className="busca busca--compacta" onSubmit={(e) => { e.preventDefault(); musica.trim() && onEscolher({ musica: musica.trim(), artista: artista.trim() }); }}>
        <input className="campo campo--pequeno" placeholder="Música" value={musica} onChange={(e) => setMusica(e.target.value)} aria-label="Música" />
        <input className="campo campo--pequeno" placeholder="Artista" value={artista} onChange={(e) => setArtista(e.target.value)} aria-label="Artista" />
        <button className="botao botao--pequeno" disabled={!musica.trim()}>Escolher</button>
      </form>
    </section>
  );
}

// ------------------------------------------------------------------
// Fim da rodada
// ------------------------------------------------------------------

export function FimDeRodada({ comp, onProxima }) {
  const r = rodadaAtual(comp);
  const classif = classificacaoDaRodada(r);
  const [frase] = useState(() => sortear(FRASES_ELIMINACAO));
  const tocou = useRef(false);
  useEffect(() => {
    if (!tocou.current) { tocou.current = true; tocar("palmas"); }
  }, []);
  return (
    <>
      <section className="hero" style={{ paddingTop: 8, paddingBottom: 16 }}>
        <p className="rotulo">Resultado</p>
        <h1 className="hero__titulo texto-ouro" style={{ fontSize: "clamp(44px, 7vw, 84px)" }}>Fim da rodada {r.numero}</h1>
        <p className="hero__sub">{r.eliminados.length === 1 ? "Uma pessoa se despede do palco." : `${r.eliminados.length} pessoas se despedem do palco.`} Obrigado pelo show! 👏</p>
        <div className="hero__lumi">
          <Mascote humor="zoando" tamanho={84} />
          <div className="balao balao--esquerda">{frase}</div>
        </div>
      </section>
      <section className="cartao" style={{ maxWidth: 720, margin: "0 auto" }}>
        <ol className="ranking">
          {classif.map((a, i) => {
            const saiu = r.eliminados.includes(a.participanteId);
            return (
              <li key={a.participanteId} className={`ranking__item revelar ${saiu ? "ranking__item--fora" : "ranking__item--top"}`} style={{ animationDelay: `${(classif.length - i) * 0.35}s` }}>
                <span className="ranking__pos">{i + 1}º</span>
                <span className="ranking__nome">
                  <b>{nomeDe(comp, a.participanteId)}</b>
                  <small>{a.musica?.musica} · {saiu ? "eliminado(a)" : "continua!"}</small>
                </span>
                <span className="ranking__pontos">{a.resultado?.pontos}</span>
                <span className={`selo ${saiu ? "" : "selo--ok"}`}>{saiu ? "sai" : "segue"}</span>
              </li>
            );
          })}
        </ol>
        <button className="botao mt" style={{ width: "100%" }} onClick={onProxima}>
          <Play size={18} fill="currentColor" /> {ativos(comp).length === 2 ? "Ir para a GRANDE FINAL" : `Começar a rodada ${r.numero + 1}`}
        </button>
      </section>
    </>
  );
}

// ------------------------------------------------------------------
// Campeão
// ------------------------------------------------------------------

export function Campeao({ comp, onNova, onInicio }) {
  const lugares = podio(comp);
  const [primeiro, segundo, terceiro] = lugares;
  const [frase] = useState(() => sortear(FRASES_CAMPEAO));
  const tocou = useRef(false);
  useEffect(() => {
    if (!tocou.current) { tocou.current = true; tocar("ovacao"); }
  }, []);
  return (
    <>
      <Confete />
      <section className="hero" style={{ paddingTop: 8 }}>
        <p className="rotulo">{comp.nome}</p>
        <div className="campeao__coroa"><Crown size={56} /></div>
        <h1 className="hero__titulo texto-ouro">{primeiro?.nome}</h1>
        <p className="hero__sub" style={{ fontSize: 22 }}>é a grande estrela da noite! 🌟</p>
        <div className="hero__lumi">
          <Mascote humor="arrasou" tamanho={96} />
          <div className="balao balao--esquerda">{frase}</div>
        </div>
      </section>
      <div className="podio">
        {[segundo, primeiro, terceiro].map((l, i) =>
          l ? (
            <div key={l.id} className={`podio__lugar podio__lugar--${i === 1 ? 1 : i === 0 ? 2 : 3}`}>
              <div className="podio__nome">{l.nome}</div>
              <div className="podio__pontos">{l.pontos} pts</div>
              <div className="podio__bloco">
                {i === 1 ? <span className="podio__estrela"><EstrelaGrande /></span> : null}
                <span className="podio__num">{i === 1 ? 1 : i === 0 ? 2 : 3}</span>
              </div>
            </div>
          ) : <div key={i} />
        )}
      </div>
      <div className="linha" style={{ justifyContent: "center", marginTop: 24 }}>
        <button className="botao" onClick={onNova}><Swords size={18} /> Nova competição</button>
        <button className="botao botao--fantasma" onClick={onInicio}>Voltar ao início</button>
      </div>
    </>
  );
}

function Confete() {
  const pecas = Array.from({ length: 70 }, (_, i) => i);
  const cores = ["#ffeaa8", "#f2b82f", "#e04fa0", "#8b5cf6", "#ffffff", "#ff8a2a"];
  return (
    <div className="confete" aria-hidden="true">
      {pecas.map((i) => (
        <span
          key={i}
          style={{
            left: `${(i * 37) % 100}%`,
            background: cores[i % cores.length],
            animationDelay: `${(i % 14) * 0.25}s`,
            animationDuration: `${3 + (i % 5) * 0.6}s`,
            width: 6 + (i % 3) * 3,
            height: 10 + (i % 4) * 3,
          }}
        />
      ))}
    </div>
  );
}
