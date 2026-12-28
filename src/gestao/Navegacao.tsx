import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  CalendarDays, CalendarRange, ChartColumn, ClipboardCheck, ClipboardList,
  Compass, House, LayoutDashboard, LockKeyhole, LogOut, Menu, PanelLeftClose, PanelLeftOpen,
  RefreshCcw, ScanLine, UserRoundPlus, UsersRound, X,
} from "lucide-react";
import { Tour } from "./Tour";
import "./navegacao.css";

export const secoes = [
  { rota: "inicio", titulo: "Visão geral", Icone: LayoutDashboard },
  { rota: "jovens", titulo: "Jovens", Icone: UsersRound },
  { rota: "inscricoes", titulo: "Inscrições", Icone: ClipboardList },
  { rota: "edicoes", titulo: "Edições e círculos", Icone: CalendarDays },
  { rota: "presencas", titulo: "Chamada e QR Code", Icone: ClipboardCheck },
  { rota: "frequencia", titulo: "Frequência anual", Icone: ChartColumn },
] as const;

const paroquia = [
  { rota: "site", titulo: "Início", Icone: House },
  { rota: "calendario", titulo: "Calendário", Icone: CalendarRange },
  { rota: "inscricao", titulo: "Ficha de inscrição", Icone: UserRoundPlus },
];
const cartaz = { rota: "qr", titulo: "Simular QR Code", Icone: ScanLine };

export type Ambiente = "previa" | "gestao" | "publico";
type Props = {
  ambiente: Ambiente;
  children: ReactNode;
  reiniciar?: () => void;
  sair?: () => void;
};

function paginaAtual(ambiente: Ambiente) {
  const rota = location.hash.slice(1).split("/")[0];
  if (ambiente === "publico" && location.pathname.startsWith("/inscricao")) return "inscricao";
  if (ambiente === "publico" && location.pathname.startsWith("/gestao")) return rota || "inicio";
  if (rota === "celular") return "qr";
  return rota || (ambiente === "gestao" ? "inicio" : "site");
}

function endereco(rota: string, ambiente: Ambiente) {
  if (ambiente === "previa") return "#" + rota;
  if (rota === "site") return "/";
  if (rota === "calendario") return "/#calendario";
  if (rota === "inscricao") return "/inscricao";
  return (ambiente === "gestao" ? "" : "/gestao") + "#" + rota;
}

export function Navegacao({ ambiente, reiniciar, sair, children }: Props) {
  const [pagina, definirPagina] = useState(() => paginaAtual(ambiente));
  const [compacto, recolher] = useState(false);
  const [gaveta, abrir] = useState(false);
  const [tour, exibirTour] = useState(() => {
    const pedido = new URLSearchParams(location.search).get("tour");
    if (pedido !== null) return pedido !== "0";
    if (ambiente === "publico") return pagina === "site";
    return !location.hash.includes("/") && !["qr", "inscricao"].includes(pagina);
  });
  const botao = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLElement>(null);
  const ajuda = useRef<HTMLButtonElement>(null);
  const previa = ambiente === "previa";
  const restrito = ambiente === "publico";
  const acesso = restrito && location.pathname.startsWith("/gestao");
  const grupos = [
    { nome: "Paróquia", itens: paroquia },
    { nome: "Área da equipe", itens: secoes.slice(0, 4) },
    { nome: "Encontrões", itens: previa ? [secoes[4], cartaz, secoes[5]] : [secoes[4], secoes[5]] },
  ];

  useEffect(() => {
    const trocar = () => {
      const ativa = paginaAtual(ambiente);
      definirPagina(ativa);
      abrir(false);
      if (ativa === "site") window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", trocar);
    return () => window.removeEventListener("hashchange", trocar);
  }, [ambiente]);

  useEffect(() => {
    if (!gaveta) return;
    const pequeno = matchMedia("(max-width: 760px)");
    const ajustar = () => { if (!pequeno.matches) abrir(false); };
    const escapar = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        abrir(false);
        botao.current?.focus();
      }
    };
    const ativo = menu.current?.querySelector<HTMLElement>("[aria-current]") ?? menu.current?.querySelector<HTMLElement>("a");
    ativo?.focus();
    pequeno.addEventListener("change", ajustar);
    window.addEventListener("keydown", escapar);
    return () => {
      pequeno.removeEventListener("change", ajustar);
      window.removeEventListener("keydown", escapar);
    };
  }, [gaveta]);

  const rotulo = compacto ? "Expandir menu" : "Recolher menu";
  const fecharTour = () => { exibirTour(false); ajuda.current?.focus({ preventScroll: true }); };
  const alternarTour = () => { abrir(false); exibirTour(!tour); };
  const paraInicio = endereco("site", ambiente);
  return <div className={"sistema" + (compacto ? " compacto" : "") + (gaveta ? " com-gaveta" : "")}>
    <div className="barra-sistema" role="banner">
      <button className="alternar-lateral movel" ref={botao} aria-label={gaveta ? "Fechar menu" : "Abrir menu"}
        aria-controls="menu-lateral" aria-expanded={gaveta} onClick={() => abrir(!gaveta)}>
        {gaveta ? <X size={21} /> : <Menu size={21} />}
      </button>
      <a href={paraInicio} className="identidade" onClick={() => { abrir(false); exibirTour(false); window.scrollTo(0,0); }}>
        <img width="39" height="36" alt="" src="/ejc.svg" />EJC <span>2027</span>
      </a>
      <span className="nome-paroquia">Paróquia Nossa Senhora da Assunção</span>
      <div className="acoes-sistema">
        {previa && <span className="sinal-previa"><i/>Prévia<span> · Dados fictícios</span></span>}
        <button type="button" ref={ajuda} className="abrir-tour" aria-expanded={tour} aria-controls={tour ? "tour-projeto" : undefined}
          aria-label="Tour pelo projeto" title="Tour pelo projeto" onClick={alternarTour}>
          <Compass size={17} />Tour<span> pelo projeto</span>
        </button>
      </div>
    </div>
    {gaveta && <button className="fundo-menu" aria-label="Fechar navegação" tabIndex={-1} onClick={() => abrir(false)} />}
    <aside id="menu-lateral" ref={menu} aria-label="Navegação do EJC"
      onBlur={(e) => {
        if (gaveta && e.relatedTarget && e.relatedTarget !== botao.current && !e.currentTarget.contains(e.relatedTarget)) abrir(false);
      }}>
      <button className="alternar-lateral desktop" aria-label={rotulo} title={rotulo}
        aria-controls="menu-lateral" aria-expanded={!compacto} onClick={() => recolher(!compacto)}>
        {compacto ? <PanelLeftOpen size={21} /> : <PanelLeftClose size={21} />}
      </button>
      <nav aria-label="Menu principal">
        {grupos.map(({nome, itens}, indice) => <section key={nome} aria-label={nome}>
          <h2>{nome}{restrito && indice === 1 && <LockKeyhole size={13} aria-label="Acesso restrito" />}</h2>
          {itens.map(({rota, titulo, Icone}) => (
            <a key={rota} href={endereco(rota, ambiente)}
              aria-label={titulo} title={titulo} aria-current={pagina === rota ? "page" : undefined}
              onClick={() => {
                abrir(false);
                if (tour) exibirTour(false);
                if (rota !== "calendario") window.scrollTo(0, 0);
              }}>
              <Icone size={19} /><span>{titulo}</span>
            </a>
          ))}
        </section>)}
      </nav>
      <div className="fim-menu">
        {restrito && !acesso && <a className="acesso-equipe" href="/gestao" aria-label="Área da equipe" title="Área da equipe">
          <LockKeyhole size={18} /><span>Área da equipe</span></a>}
        {sair && <button type="button" onClick={sair} aria-label="Sair" title="Sair"><LogOut size={18} /><span>Sair</span></button>}
        {reiniciar && <button type="button" onClick={reiniciar} aria-label="Reiniciar prévia" title="Reiniciar prévia">
          <RefreshCcw size={17} /><span>Reiniciar prévia</span></button>}
      </div>
    </aside>
    {tour && <Tour ambiente={ambiente} fechar={fecharTour} />}
    <div className="conteudo-sistema" inert={gaveta}>{children}</div>
  </div>;
}
