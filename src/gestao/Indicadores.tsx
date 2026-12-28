import { ResumoGeral, Recentes } from "./Acompanhamento";
import { useState } from "react";
import { CalendarCheck2 } from "lucide-react";
import { circulos } from "../../shared/gestao";
import type { Evento, Esperado, Painel } from "../../shared/gestao";
import { percentual } from "./api";
import { Circulo } from "./Comum";

export const meses = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];
export function listaEvento(painel: Painel, evento: Evento) {
  return painel.frequencia.filter((r) => r.eventoId === evento.id);
}

function Grafico({ painel, anual = false }: { painel: Painel; anual?: boolean }) {
  const colunas = painel.eventos.map((evento) => {
    const lista = listaEvento(painel, evento);
    const presentes = lista.filter((j) => j.registrado).length;
    return { evento, total: lista.length, presentes };
  });
  const maior = Math.max(1, ...colunas.filter((item) => item.evento.situacao !== "cancelado").map((item) => item.presentes));
  return <section className="painel grafico">
    <div className="linha entre">
      <h3>{anual ? "Participação mensal" : "Presença nos Encontrões"}</h3>
      <a href={anual ? "#presencas" : "#frequencia"}>{anual ? "Ver chamadas" : "Ver frequência"}</a>
    </div>
    <div className="barras">
      {colunas.map(({ evento, total, presentes }) => {
        const valor = anual ? percentual(presentes, total) : String(presentes);
        const tamanho = 100 * presentes / (anual ? total || 1 : maior);
        const visivel = evento.iniciado && evento.situacao !== "cancelado";
        return <a key={evento.id} href={"#presencas/" + evento.id}
          aria-label={meses[evento.mes-1] + " · " + (visivel ? valor : "Sem chamada")}>
          <span className="trilho"><i style={{ height: (visivel ? tamanho : 0) + "%" }}>
            <b>{visivel ? valor : "–"}</b>
          </i></span><span>{meses[evento.mes-1]}</span>
        </a>;
      })}
    </div>
    <p className="ajuda">O traço indica que o mês ainda não tem chamada válida.</p>
  </section>;
}

export function Visao({ painel, ano }: { painel: Painel; ano: number }) {
  const { eventos } = painel;
  return <>
    <ResumoGeral painel={painel} ano={ano} />
    <Grafico painel={painel} />
    <section className="painel">
      <div className="linha entre"><h3>Encontrões de {ano}</h3><a href="#presencas">Gerenciar frequência</a></div>
      <div className="resumo-meses">
        {eventos.map((e) => {
          const grupo = listaEvento(painel, e);
          return <a key={e.id} href={"#presencas/" + e.id} className={e.aberta ? "aberta" : ""}>
            <CalendarCheck2 size={17} /> {e.data.split("-").reverse().slice(0,2).join("/")}
            <small>{e.situacao === "cancelado" ? "Cancelado" : e.aberta ? "Aberto" : e.iniciado ?
              grupo.filter((j) => j.registrado).length + " presentes" : "Previsto"}</small>
          </a>;
        })}
      </div>
    </section>
    <Recentes painel={painel} />
  </>;
}

export function Frequencia({ painel }: { painel: Painel }) {
  const [filtro, setFiltro] = useState("");
  const [cor, setCor] = useState("");
  const [busca, setBusca] = useState("");
  const fechados = painel.eventos.filter((e) => e.iniciado && !e.aberta && e.situacao !== "cancelado");
  const indices = new Map<string, Map<number, Esperado>>();
  for (const linha of painel.frequencia) {
    if (!indices.has(linha.id)) indices.set(linha.id, new Map());
    indices.get(linha.id)!.set(linha.eventoId, linha);
  }
  const nomes = [...indices.values()].flatMap((itens) => {
    const registros = [...itens.values()].filter((r) => (!filtro || r.ano === Number(filtro)) &&
      (!cor || (r.circulo ?? "pendente") === cor));
    const pessoa = registros.at(-1);
    if (!pessoa || !pessoa.nome.toLowerCase().includes(busca.trim().toLowerCase())) return [];
    const elegiveis = fechados.filter((e) => registros.some((r) => r.eventoId === e.id));
    const presentes = elegiveis.filter((e) => itens.get(e.id)?.registrado);
    return [{ pessoa, registros, total: percentual(presentes.length, elegiveis.length) }];
  });
  return <>
    <Grafico painel={painel} anual />
    <section className="painel tabela-painel">
      <h3>Frequência individual</h3>
      <p className="ajuda">O percentual considera só os Encontrões encerrados em que o jovem era esperado.</p>
      <div className="filtros">
        <input type="search" placeholder="Buscar por nome" aria-label="Buscar por nome" value={busca}
          onChange={(e) => setBusca(e.target.value)} />
        <select value={filtro} aria-label="Edição de origem" onChange={(e) => setFiltro(e.target.value)}>
          <option value="">Todas as edições</option>
          {painel.edicoes.map((e) => <option key={e.ano} value={e.ano}>{e.numero}º EJC</option>)}
        </select>
        <select value={cor} aria-label="Círculo" onChange={(e) => setCor(e.target.value)}>
          <option value="">Todos os círculos</option>
          {circulos.map((v) => <option key={v}>{v}</option>)}<option value="pendente">Sem círculo</option>
        </select>
      </div>
      {!nomes.length ? <p className="vazio">Nenhum registro para esta seleção.</p> :
        <div className="rolagem"><table className="anual">
          <thead><tr><th>Jovem</th>{painel.eventos.map((e) => <th key={e.id}>{meses[e.mes - 1]}</th>)}<th>%</th></tr></thead>
          <tbody>{nomes.map(({ pessoa, registros, total }) =>
            <tr key={pessoa.id}>
              <td>{pessoa.nome}<small><Circulo cor={pessoa.circulo} /> · {pessoa.ano}</small></td>
              {painel.eventos.map((evento) => {
                const item = registros.find((r) => r.eventoId === evento.id);
                const estado = !item || evento.situacao === "cancelado" ? "Fora da lista" :
                  item.registrado ? "Presente" : evento.aberta ? "Sem registro" : "Ausente";
                return <td key={evento.id}>
                  <span aria-label={estado} title={estado} className={estado === "Presente" ? "positivo" : estado === "Ausente" ? "negativo" : ""}>
                    {estado === "Presente" ? "✓" : estado === "Ausente" ? "×" : estado === "Sem registro" ? "…" : "–"}
                  </span>
                </td>;
              })}
              <td title={total === "—" ? "Sem eventos elegíveis" : undefined}>{total}</td>
            </tr>)}</tbody>
        </table></div>}
      <p className="ajuda">✓ Presente　 × Ausente　 … Sem registro　 – Sem evento elegível</p>
    </section>
  </>;
}
