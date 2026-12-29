import { useState } from "react";
import { ArrowRight, ArrowUpRight, CalendarDays, Church, Download, FileCheck2, Filter, ListChecks, QrCode, Search, UserRoundCheck, Users, UserRoundPlus } from "lucide-react";
import { circulos, cores, ehParticipante, rotulos } from "../../shared/gestao";
import type { Evento, Painel, Resumo } from "../../shared/gestao";
import { ImagemPerfil } from "./FotoPerfil";
import { Circulo } from "./Comum";
import { normalizar, percentual, hora } from "./api";
import { formatarData } from "../datas";

type Props = { painel: Painel; ano: number; mostrarQR?: () => void };

function exportar(fichas: Resumo[]) {
  // A exportação contém as colunas visíveis, com proteção de campos de planilha.
  const celula = (s: string) => {
    const seguro = /^[\s]*[=+@-]/u.test(s) ? "'" + s : s;
    return '"' + seguro.replaceAll('"', '""') + '"';
  };
  const linhas = [
    ["Nome", "Como chamar", "Comunidade", "Ano", "Círculo", "Situação"],
    ...fichas.map((j) => [j.nome,j.chamado,j.comunidade,String(j.ano),j.circulo ?? "",rotulos[j.situacao]]),
  ];
  const csv = "\uFEFF" + linhas.map((itens) => itens.map(celula).join(";")).join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
  link.download = "ejc-cadastros.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export function Recentes({ painel }: Pick<Props,"painel">) {
  const [busca, setBusca] = useState("");
  const [grupo, setGrupo] = useState("");
  const [mais, setMais] = useState(false);
  const termo = normalizar(busca);
  const lista = painel.jovens.filter((j) =>
    (!grupo || (grupo === "inscricoes" ? !ehParticipante(j.situacao) : j.circulo === grupo)) &&
    normalizar([j.nome,j.chamado,j.comunidade,j.circulo,j.ano].join(" ")).includes(termo));
  return <section className="cadastros-portal" aria-labelledby="cadastros-recentes">
    <div className="linha entre">
      <div><p className="legenda">Fichas da paróquia</p><h2 id="cadastros-recentes">Cadastros recentes</h2></div>
      <button className="secundario" disabled={!lista.length} onClick={() => exportar(lista)}>
        <Download size={16} />Exportar CSV
      </button>
    </div>
    <div className="filtros">
      <label className="pesquisa"><Search size={17} />
        <input aria-label="Pesquisar fichas" type="search" placeholder="Buscar por nome, círculo ou comunidade"
          value={busca} onChange={(e) => { setBusca(e.target.value); setMais(false); }} />
      </label>
      <label className="grupo-portal"><Filter size={16} />
        <select value={grupo} aria-label="Filtrar cadastros" onChange={(e) => { setGrupo(e.target.value); setMais(false); }}>
          <option value="">Todos os círculos</option>
          {circulos.map((cor) => <option key={cor}>{cor}</option>)}
          <option value="inscricoes">Inscrições</option>
        </select>
      </label>
    </div>
    <div className="rolagem">
      <table><thead><tr><th>Jovem</th><th>Comunidade</th><th>Edição</th><th>Círculo</th><th>Situação</th><th aria-label="Abrir cadastro" /></tr></thead>
        <tbody>
          {lista.slice(0,mais ? undefined : 5).map((j) => <tr key={j.id}>
            <td><a className="nome-jovem" href={"#jovens/" + j.id}>
              <ImagemPerfil nome={j.nome} valor={j.perfil} id={j.id} versao={j.versao}/>
              <span>{j.nome}<small>{j.chamado}</small></span>
            </a></td>
            <td>{j.comunidade}</td><td>{painel.edicoes.find((ed) => ed.ano === j.ano)?.numero}º EJC · {j.ano}</td>
            <td><Circulo cor={j.circulo} /></td>
            <td><span className={"selo " + j.situacao}>{rotulos[j.situacao]}</span></td>
            <td><a href={"#jovens/" + j.id}
              aria-label={"Abrir ficha de " + j.nome}><ArrowUpRight size={16} /></a></td>
          </tr>)}
        </tbody>
      </table>
      {!lista.length && <p className="ajuda">Nenhum cadastro para esta seleção.</p>}
    </div>
    {lista.length > 5 && <button className="link" onClick={() => setMais(!mais)}>
      {mais ? "Mostrar só os cinco mais recentes" : "Ver todos os " + lista.length + " cadastros"}
    </button>}
  </section>;
}

function Distribuicao({ painel, evento }: { painel: Painel; evento?: Evento }) {
  const pessoas = painel.frequencia.filter((j) => j.eventoId === evento?.id);
  const presentes = pessoas.filter((j) => j.registrado);
  const recentes = [...presentes].sort((a,b) => b.registrado! - a.registrado!).slice(0,4);
  const taxa = (100 * presentes.length / (pessoas.length || 1));
  const mes = evento && formatarData(evento.data).mes;
  const ativos = painel.jovens.filter((j) => j.situacao === "ativo");
  return (
    <div className="detalhe-indicadores">
      <article>
        <div className="linha entre">
          <h3>{evento ? "Presença por círculo" : "Ativos por círculo"}</h3>
          <span className="ref-mes">{evento ? mes : ativos.length + " ativos"}</span>
        </div>
        {[...circulos, null].map((cor) => {
          const total = (evento ? pessoas : ativos).filter((j) => j.circulo === cor).length;
          const presentesCor = evento ? presentes.filter((j) => j.circulo === cor).length : total;
          if (!cor && total === 0) return null;
          const tamanho = 100*presentesCor/((evento ? total : ativos.length) || 1);
          return <div className="barra-grupo" key={cor ?? "outro"}>
            <span>{cor ?? "Pendente"}</span>
            <div><i style={{ width:tamanho + "%", backgroundColor:cor ? cores[cor] : "#829289" }} /></div>
            <strong>{evento ? presentesCor + " de " + total : total}</strong>
          </div>;
        })}
      </article>
      <article>
        <h3>Participação no mês</h3>
        <div className="linha-donut">
          <div className="anel" style={{ background: "conic-gradient(var(--verde) " + taxa + "%, #e8ece6 0)" }}>
            <strong>{pessoas.length ? Math.round(taxa) + "%" : "—"}</strong>
          </div>
          <div className="legenda-anel">
            <p><span>Presentes</span><b>{presentes.length}</b></p>
            <p><span>{evento?.aberta ? "Pendentes" : "Ausentes"}</span><b>{pessoas.length-presentes.length}</b></p>
            <p><span>Esperados</span><b>{pessoas.length}</b></p>
          </div>
        </div>
        <a className="link" href={evento ? "#presencas/" + evento.id : "#presencas"}>Acompanhar chamada <ArrowRight size={15} /></a>
      </article>
      <article>
        <div className="linha entre"><h3>Últimas presenças</h3><a className="link" href="#frequencia">Ver ano <ArrowUpRight size={14} /></a></div>
        {recentes.map((j) => <div className="ultima-pessoa" key={j.id}>
          <span className="iniciais">{j.nome.split(" ").map((p) => p[0]).slice(0,2).join("")}</span>
          <div><strong>{j.chamado}</strong><Circulo cor={j.circulo} /></div>
          <time>{hora(j.registrado!)}</time>
        </div>)}
        {!recentes.length && <p className="ajuda">A lista vai mostrar as confirmações pelo celular e pela recepção.</p>}
      </article>
    </div>
  );
}

export function ResumoGeral({ painel, ano, mostrarQR }: Props) {
  const ativos = painel.jovens.filter((j) => j.situacao === "ativo");
  const comPastoral = ativos.filter((j) => j.engajado);
  const inscricoes = painel.jovens.filter((j) => j.ano === ano && !ehParticipante(j.situacao) && j.situacao !== "desistente");
  const evento = painel.eventos.find((e) => e.aberta) ?? [...painel.eventos].reverse().find((e) => e.iniciado && e.situacao !== "cancelado");
  const lista = painel.frequencia.filter((j) => j.eventoId === evento?.id);
  const total = lista.filter((j) => j.registrado).length;
  const itens = [
    { titulo:"Jovens ativos", valor:ativos.length, nota:painel.jovens.length + " cadastros no total", Icone:Users, rota:"jovens/ativos" },
    { titulo:"Com pastoral", valor:comPastoral.length, nota:ativos.length ? percentual(comPastoral.length,ativos.length) + " dos ativos" : "Entre os ativos", Icone:Church, rota:"jovens" },
    { titulo:"Candidatos do EJC", valor:inscricoes.length, nota:"Edição de " + ano, Icone:FileCheck2, rota:"jovens/pendentes/" + ano },
    { titulo:"Presenças", valor:total, nota:evento ? formatarData(evento.data).extensa + " · " + lista.length + " esperados" : "Aguardando chamada", Icone:UserRoundCheck, rota:"presencas" },
  ];
  return (
    <section className="acompanhamento" aria-labelledby="titulo-balanco">
      <div className="linha entre">
        <div><p className="legenda">Acompanhamento</p><h2 id="titulo-balanco">Como estamos?</h2></div>
        <div className="linha">
          {evento?.aberta ? <a className="sinal" href={"#presencas/" + evento.id}><i/> Chamada aberta</a> : null}
          {mostrarQR && <a className="link ir-agenda" href="#calendario"><CalendarDays size={16} /> Calendário</a>}
        </div>
      </div>
      <div className="cards-resumo">
        {itens.map(({titulo,valor,nota,Icone,rota}) => <a key={titulo} href={"#"+rota}>
          <span><Icone size={22} /></span>
          <div><p>{titulo}</p><strong>{valor}</strong><small>{nota}</small></div>
          <ArrowUpRight size={15} />
        </a>)}
      </div>
      <Distribuicao painel={painel} evento={evento} />
      <div className="atalhos-ejc">
        <article>
          <UserRoundPlus size={30} />
          <h3>Cadastre um jovem</h3>
          <p>Registre o EJC de origem, o círculo e a caminhada na comunidade.</p>
          <a href="#jovens/novo">Abrir cadastro <ArrowRight size={16} /></a>
        </article>
        <button type="button" onClick={() => mostrarQR ? mostrarQR() : location.hash = "presencas"}>
          <span className="atalho-icone"><QrCode size={28} /></span>
          <span><strong>Chamada e QR Code</strong><small>Cartaz do Encontrão e confirmação pelo celular.</small></span><ArrowUpRight size={19} />
        </button>
        <a href={"#jovens/pendentes/" + ano} className="ir-inscricao">
          <span className="atalho-icone"><ListChecks size={27} /></span>
          <span><strong>Candidatos do EJC</strong><small>Acompanhe as fichas recebidas pela equipe.</small></span><ArrowUpRight size={19} />
        </a>
      </div>
    </section>
  );
}
