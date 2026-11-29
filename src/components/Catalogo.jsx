import { useMemo, useState } from "react";
import { ListMusic, Shuffle, Search } from "lucide-react";
import { GENEROS, CATALOGO, musicasDoGenero, sortearMusica } from "../lib/catalogo.js";

const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export default function Catalogo({ onEscolher, titulo = "Músicas prontas", compacto = false }) {
  const [genero, setGenero] = useState("todas");
  const [filtro, setFiltro] = useState("");
  const [todas, setTodas] = useState(false);

  const lista = useMemo(() => {
    const f = norm(filtro.trim());
    // com filtro, procura em todos os gêneros
    const base = musicasDoGenero(f ? "todas" : genero);
    return f ? base.filter((m) => norm(`${m.musica} ${m.artista}`).includes(f)) : base;
  }, [filtro, genero]);
  const limite = compacto || todas || filtro ? lista.length : 12;
  const rotuloGenero = GENEROS.find((g) => g.id === genero)?.rotulo.replace(/^\S+\s/, "");

  return (
    <section className="cartao">
      <div className="linha entre" style={{ marginBottom: 12 }}>
        <h2 className="cartao__titulo" style={{ margin: 0 }}><ListMusic size={20} /> <span>{titulo} <span className="texto-ouro">· {CATALOGO.length}</span></span></h2>
        <button className="botao botao--pequeno" onClick={() => onEscolher(sortearMusica([], genero))} title={`Sortear uma música de: ${rotuloGenero}`}>
          <Shuffle size={15} /> Sortear
        </button>
      </div>
      <div className="chips abas-genero" role="tablist" aria-label="Gêneros">
        {GENEROS.map((g) => (
          <button
            key={g.id}
            role="tab"
            aria-selected={genero === g.id && !filtro}
            className={`chip ${genero === g.id && !filtro ? "chip--ativo" : ""}`}
            onClick={() => { setGenero(g.id); setFiltro(""); setTodas(false); }}
          >
            {g.rotulo} <span className="chip__conta">{musicasDoGenero(g.id).length}</span>
          </button>
        ))}
      </div>
      <div className="busca busca--compacta" style={{ margin: "12px 0", position: "relative" }}>
        <Search size={15} style={{ position: "absolute", left: 14, top: 13, color: "var(--faint)" }} />
        <input className="campo campo--pequeno" style={{ paddingLeft: 38 }} placeholder="Filtrar por música ou artista (em todas)" value={filtro} onChange={(e) => setFiltro(e.target.value)} aria-label="Filtrar músicas" />
      </div>
      <div className={`catalogo ${compacto ? "catalogo--compacto" : ""}`}>
        {lista.slice(0, limite).map((m) => (
          <button key={`${m.genero}-${m.musica}-${m.artista}`} className="faixa" onClick={() => onEscolher(m)}>
            <span className={`faixa__pos ${m.genero === "top" && m.pos <= 3 && genero === "top" && !filtro ? "faixa__pos--top" : ""}`}>
              {filtro || genero === "todas" ? GENEROS.find((g) => g.id === m.genero)?.rotulo.split(" ")[0] : m.pos}
            </span>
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
