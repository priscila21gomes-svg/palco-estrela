import { useMemo, useState } from "react";
import { Flame, Shuffle, Search } from "lucide-react";
import { MAIS_CANTADAS, sortearMusica } from "../lib/catalogo.js";

export default function Catalogo({ onEscolher, titulo = "As mais cantadas", compacto = false }) {
  const [filtro, setFiltro] = useState("");
  const [todas, setTodas] = useState(false);

  const lista = useMemo(() => {
    const f = filtro.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    if (!f) return MAIS_CANTADAS;
    return MAIS_CANTADAS.filter((m) =>
      `${m.musica} ${m.artista}`.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").includes(f)
    );
  }, [filtro]);
  const limite = compacto || todas || filtro ? lista.length : 12;

  return (
    <section className="cartao">
      <div className="linha entre" style={{ marginBottom: 12 }}>
        <h2 className="cartao__titulo" style={{ margin: 0 }}><Flame size={20} /> <span>{titulo}</span></h2>
        <button className="botao botao--pequeno" onClick={() => onEscolher(sortearMusica())}>
          <Shuffle size={15} /> Sortear
        </button>
      </div>
      <div className="busca busca--compacta" style={{ marginBottom: 12, position: "relative" }}>
        <Search size={15} style={{ position: "absolute", left: 14, top: 13, color: "var(--faint)" }} />
        <input className="campo campo--pequeno" style={{ paddingLeft: 38 }} placeholder="Filtrar por música ou artista" value={filtro} onChange={(e) => setFiltro(e.target.value)} aria-label="Filtrar músicas" />
      </div>
      <div className={`catalogo ${compacto ? "catalogo--compacto" : ""}`}>
        {lista.slice(0, limite).map((m) => (
          <button key={m.pos} className="faixa" onClick={() => onEscolher(m)}>
            <span className={`faixa__pos ${m.pos <= 3 ? "faixa__pos--top" : ""}`}>{m.pos}</span>
            <span className="faixa__info">
              <span className="faixa__nome">{m.musica}</span>
              <span className="faixa__artista">{m.artista}</span>
            </span>
          </button>
        ))}
      </div>
      {lista.length === 0 && <p className="pequeno">Nenhuma música com esse nome na lista. Use a busca lá em cima!</p>}
      {!compacto && !filtro && !todas && lista.length > limite && (
        <button className="link mt" onClick={() => setTodas(true)}>Ver todas as {lista.length} músicas</button>
      )}
    </section>
  );
}
