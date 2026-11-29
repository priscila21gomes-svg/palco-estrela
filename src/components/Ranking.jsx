import { useEffect, useState } from "react";
import { Trophy, Cloud, HardDrive, Loader2 } from "lucide-react";
import { rankingGeral, rankingCantores, rankingNaNuvem } from "../lib/ranking.js";

const MEDALHAS = ["🥇", "🥈", "🥉"];

export function ListaRanking({ itens, ehEu, valor, sub, vazio = "Ninguém cantou ainda. O palco é seu!" }) {
  if (!itens) return <div className="centro"><Loader2 size={18} className="giro" /></div>;
  if (itens.length === 0) return <p className="pequeno" style={{ fontStyle: "italic" }}>{vazio}</p>;
  return (
    <ol className="ranking">
      {itens.map((r, i) => (
        <li
          key={r.id || `${r.jogador}-${i}`}
          className={`ranking__item ${ehEu && ehEu(r) ? "ranking__item--eu" : i < 3 ? "ranking__item--top" : ""}`}
        >
          <span className="ranking__pos">{MEDALHAS[i] || `${i + 1}º`}</span>
          <span className="ranking__nome">
            <b>{r.jogador}</b>
            {sub && <small>{sub(r)}</small>}
          </span>
          <span className={`ranking__pontos ${i === 0 ? "texto-ouro" : ""}`}>{valor(r)}</span>
        </li>
      ))}
    </ol>
  );
}

export default function PainelRanking({ versao = 0 }) {
  const [aba, setAba] = useState("geral");
  const [dados, setDados] = useState({ geral: null, cantores: null });

  useEffect(() => {
    let vivo = true;
    Promise.all([rankingGeral(10), rankingCantores(10)])
      .then(([geral, cantores]) => vivo && setDados({ geral, cantores }))
      .catch(() => vivo && setDados({ geral: [], cantores: [] }));
    return () => { vivo = false; };
  }, [versao]);

  return (
    <section className="cartao">
      <div className="linha entre" style={{ marginBottom: 12 }}>
        <h2 className="cartao__titulo" style={{ margin: 0 }}><Trophy size={20} /> <span className="texto-ouro">Ranking</span></h2>
        <span className="selo" title={rankingNaNuvem ? "Ranking compartilhado (Supabase)" : "Salvo só neste aparelho"}>
          {rankingNaNuvem ? <Cloud size={11} /> : <HardDrive size={11} />} {rankingNaNuvem ? "online" : "neste aparelho"}
        </span>
      </div>
      <div className="abas" role="tablist">
        {[["geral", "Melhores notas"], ["cantores", "Cantores"]].map(([id, label]) => (
          <button key={id} role="tab" aria-selected={aba === id} className={`aba ${aba === id ? "aba--ativa" : ""}`} onClick={() => setAba(id)}>
            {label}
          </button>
        ))}
      </div>
      {aba === "geral" ? (
        <ListaRanking itens={dados.geral} valor={(r) => r.pontos} sub={(r) => `${r.musica}${r.artista ? ` · ${r.artista}` : ""}`} />
      ) : (
        <ListaRanking itens={dados.cantores} valor={(r) => r.media} sub={(r) => `média de ${r.musicas} música${r.musicas > 1 ? "s" : ""}`} />
      )}
    </section>
  );
}
