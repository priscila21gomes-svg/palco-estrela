import { useEffect, useRef, useState } from "react";
import { Crown, RotateCcw, Music2, Trophy, Star, ArrowRight, FastForward } from "lucide-react";
import { classificacao } from "../lib/pontuacao.js";
import { salvarPontuacao, rankingDaMusica } from "../lib/ranking.js";
import { ListaRanking } from "./Ranking.jsx";
import PainelRanking from "./Ranking.jsx";
import { EstrelaGrande } from "./Logo.jsx";
import Mascote from "./Mascote.jsx";
import { fraseDoResultado } from "../lib/frases.js";
import { tocar, reacaoParaNota, silenciar, DURACAO_SUSPENSE } from "../lib/sons.js";

function Barra({ rotulo, valor, cor }) {
  return (
    <div className="barra">
      <div className="barra__rotulo"><span>{rotulo}</span><b>{valor}</b></div>
      <div className="barra__trilho"><div style={{ width: `${valor}%`, background: cor }} /></div>
    </div>
  );
}

export default function Resultado({ sessao, jogador, resultado, onDeNovo, onOutra, onSalvo, competicao }) {
  const [salvo, setSalvo] = useState(null);
  const [ranking, setRanking] = useState(null);
  const jaSalvou = useRef(false);
  const cls = classificacao(resultado.pontos);
  const [fala] = useState(() => fraseDoResultado(resultado));
  const valido = resultado.segundosCantados >= 10;
  const estrelas = Math.max(1, Math.min(5, Math.round(resultado.pontos / 20)));
  const eu = (r) => r.jogador.trim().toLowerCase() === jogador.trim().toLowerCase() && r.pontos === resultado.pontos;

  // suspense: rufar de tambores e números girando, depois prato + revelação
  // e a plateia reage (aplausos pra quem foi bem, vaia de brincadeira pra quem foi mal)
  const [revelado, setRevelado] = useState(false);
  const [girando, setGirando] = useState(0);
  const timers = useRef([]);
  const revelar = (pulou = false) => {
    if (revelado) return;
    timers.current.forEach(clearTimeout);
    if (pulou) silenciar();
    setRevelado(true);
    tocar("prato");
    timers.current = [setTimeout(() => tocar(reacaoParaNota(resultado)), 450)];
  };
  const revelarRef = useRef(revelar);
  revelarRef.current = revelar;
  const comecou = useRef(false);
  useEffect(() => {
    if (!comecou.current) {
      comecou.current = true;
      tocar("rufar");
    }
    const id = setTimeout(() => revelarRef.current(), DURACAO_SUSPENSE * 1000 + 150);
    return () => {
      clearTimeout(id);
      timers.current.forEach(clearTimeout);
    };
  }, []);
  useEffect(() => {
    if (revelado) return;
    const id = setInterval(() => setGirando(Math.floor(Math.random() * 100)), 70);
    return () => clearInterval(id);
  }, [revelado]);

  useEffect(() => {
    if (jaSalvou.current) return;
    jaSalvou.current = true;
    (async () => {
      if (valido) {
        const r = await salvarPontuacao({
          jogador: jogador.trim().slice(0, 40),
          musica: sessao.musica,
          artista: sessao.artista || null,
          chave_musica: sessao.chave,
          video_id: sessao.videoId,
          pontos: resultado.pontos,
          ritmo: resultado.ritmo,
          afinacao: resultado.afinacao,
          estabilidade: resultado.estabilidade,
          segundos_cantados: resultado.segundosCantados,
        }).catch(() => ({ nuvem: false }));
        setSalvo(r);
        onSalvo && onSalvo();
      }
      setRanking(await rankingDaMusica(sessao.chave, 10).catch(() => []));
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const posicao = ranking ? ranking.findIndex(eu) : -1;

  if (!revelado) {
    return (
      <div className="suspense" onClick={() => revelar(true)}>
        <p className="rotulo">{jogador} · {sessao.musica}</p>
        <h1 className="hero__titulo texto-ouro suspense__titulo">E a nota é…</h1>
        <div className="trofeu__estrela suspense__estrela">
          <EstrelaGrande />
          <span className="trofeu__pontos suspense__numero">{girando}</span>
        </div>
        <div className="lumi-fala" style={{ marginTop: 18 }}>
          <Mascote humor="torcendo" tamanho={90} />
          <div className="balao balao--esquerda">Rufem os tambores… 🥁</div>
        </div>
        <button className="link mt" onClick={(e) => { e.stopPropagation(); revelar(true); }}>
          <FastForward size={13} style={{ verticalAlign: -2 }} /> Revelar agora
        </button>
      </div>
    );
  }

  return (
    <div className="grade">
      <div className="coluna">
        <section className="cartao trofeu">
          <div className="trofeu__estrela revelacao">
            <EstrelaGrande />
            <span className="trofeu__pontos" style={resultado.pontos >= 100 ? { fontSize: 46 } : undefined}>{resultado.pontos}</span>
          </div>
          <div className="estrelas" aria-label={`${estrelas} de 5 estrelas`}>
            {[1, 2, 3, 4, 5].map((i) => (
              <Star key={i} size={22} color="#F2B82F" fill={i <= estrelas ? "#F2B82F" : "transparent"} />
            ))}
          </div>
          <h1 className="trofeu__titulo texto-ouro">{cls.titulo}</h1>
          <p className="trofeu__quem">{jogador} · {sessao.musica}</p>
          {resultado.bonus?.length > 0 && (
            <div className="bonus">
              {resultado.bonus.map((b, i) => (
                <span key={b.nome} className="bonus__item" style={{ animationDelay: `${0.5 + i * 0.25}s` }}>
                  <b>+{b.pontos}</b> {b.nome}
                </span>
              ))}
            </div>
          )}
          {posicao === 0 && ranking.length > 1 && <span className="recorde"><Crown size={16} /> Novo recorde dessa música!</span>}
          {posicao > 0 && <p className="pequeno">Você ficou em <b style={{ color: "var(--gold1)" }}>{posicao + 1}º lugar</b> nessa música</p>}
          <div className="lumi-fala trofeu__lumi">
            <Mascote humor={fala.humor} tamanho={110} />
            <div className="balao balao--esquerda" style={{ textAlign: "left" }}>
              {fala.frase}
              {fala.detalhe && <small>{fala.detalhe}</small>}
            </div>
          </div>
        </section>

        <section className="cartao">
          <h2 className="cartao__titulo">Sua apresentação</h2>
          <Barra rotulo="Ritmo" valor={resultado.ritmo} cor="linear-gradient(90deg, #e04fa0, #ff8a2a)" />
          <Barra rotulo="Afinação" valor={resultado.afinacao} cor="linear-gradient(90deg, #8fd19e, #f2b82f)" />
          <Barra rotulo="Estabilidade" valor={resultado.estabilidade} cor="linear-gradient(90deg, #8b5cf6, #a78bfa)" />
          <p className="pequeno mt">
            {!valido
              ? "Você cantou pouquinho, então essa nota não entrou no ranking."
              : salvo
              ? salvo.nuvem ? "Nota salva no ranking ✓" : "Nota salva no ranking deste aparelho ✓"
              : "Salvando no ranking…"}
          </p>
          <div className="linha mt">
            {competicao ? (
              <button className="botao" onClick={competicao.onContinuar}>{competicao.rotulo} <ArrowRight size={17} /></button>
            ) : (
              <>
                <button className="botao" onClick={onDeNovo}><RotateCcw size={17} /> Cantar de novo</button>
                <button className="botao botao--fantasma" onClick={onOutra}><Music2 size={17} /> Outra música</button>
              </>
            )}
          </div>
        </section>
      </div>

      <aside className="coluna">
        <section className="cartao">
          <h2 className="cartao__titulo"><Trophy size={20} /> <span>Top 10 · <span className="texto-ouro">{sessao.musica}</span></span></h2>
          <ListaRanking itens={ranking} ehEu={eu} valor={(r) => r.pontos} sub={(r) => new Date(r.criado_em).toLocaleDateString("pt-BR")} />
        </section>
        {(salvo || !valido) && <PainelRanking versao={salvo ? 1 : 0} />}
      </aside>
    </div>
  );
}
