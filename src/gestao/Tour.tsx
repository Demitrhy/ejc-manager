import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Compass, X } from "lucide-react";
import type { Ambiente } from "./Navegacao";
import { ExemplosTour } from "./ExemplosTour";

type Passo = {
  rota: string;
  titulo: string;
  texto: string;
  amostra?: number;
  alvo?: string;
  somentePrevia?: boolean;
};

const roteiro: Passo[] = [
  { rota: "calendario", titulo: "Planeje os Encontrões",
    texto: "O Encontrão acontece no último domingo de cada mês. Alterne entre grade e lista, abra a data para ver o local e o horário ou baixe o calendário do ano." },
  { rota: "inicio", titulo: "Leia os indicadores", amostra: 0,
    texto: "Veja quantos jovens estão ativos, quantos participam de pastorais e quantas inscrições chegaram. Se houver uma chamada aberta, acompanhe os presentes por círculo." },
  { rota: "edicoes", titulo: "Prepare a edição do EJC", amostra: 1,
    texto: "Em Edições, abra o cadastro público do ano escolhido. Clique em uma cor para ver os jovens daquela turma ou em Círculos e líderes para organizar a liderança." },
  { rota: "ficha-tour", titulo: "Conheça a ficha de inscrição", somentePrevia: true,
    texto: "Em Jovens, clique em Abrir ficha pública. Na etapa Igreja, escolha a cor pelos nomes dos líderes. Quem tem dúvida pode escolher “Ainda não sei” e confirmar depois com a equipe." },
  { rota: "jovens", titulo: "Avalie as fichas recebidas", amostra: 2,
    texto: "Em Jovens, filtre a situação por Candidatos do EJC. Abra a ficha e escolha Avaliar inscrição para conferir os líderes e atualizar a situação após o encontro." },
  { rota: "jovens", titulo: "Encontre o cadastro de um jovem", amostra: 3,
    texto: "Pesquise pelo nome ou telefone antes de cadastrar. Em Dados pessoais, envie uma foto ou escolha um dos seis avatares. Para trocar ou remover a imagem, abra a ficha em Jovens e clique em Editar." },
  { rota: "jovens", titulo: "Registre o histórico no EJC",
    texto: "O cadastro termina em Igreja. Para registrar funções, equipes e anos de serviço, abra a ficha salva e clique em Participação e histórico." },
  { rota: "circulos", titulo: "Organize os círculos e a liderança",
    texto: "Use Criar círculo para escolher o primeiro responsável. Em cada cor, Adicionar líder inclui outra pessoa. O lápis altera a função e a lixeira remove o vínculo da pessoa com o círculo daquela edição." },
  { rota: "presencas", titulo: "Abra a chamada na recepção", amostra: 4,
    texto: "Escolha o mês, defina a duração e abra a chamada. Use Exibir QR Code para imprimir o cartaz. No primeiro acesso, use o código da ficha em Jovens → Código para presença." },
  { rota: "qr", titulo: "Confirme pelo celular", somentePrevia: true,
    texto: "Simule a leitura no celular ilustrado. Confira o nome e o círculo e confirme a presença. A chamada recebe o registro fictício na hora, uma única vez por jovem." },
  { rota: "presencas", titulo: "Confira quem já chegou",
    texto: "Filtre por círculo, edição ou presença. Confira o nome e o círculo em Confirmar na recepção para quem chegou sem celular. Ao encerrar, o QR expira. Reabrir gera outro código e preserva as confirmações." },
  { rota: "frequencia", titulo: "Compare a frequência do ano", amostra: 5,
    texto: "Escolha o ano e filtre a tabela por jovem, edição ou círculo. A porcentagem usa só as chamadas encerradas em que o jovem estava na lista." },
  { rota: "inicio", titulo: "Consulte as fichas recentes", alvo: "cadastros-recentes",
    texto: "Busque por nome ou comunidade e filtre por círculo. Clique no nome para abrir a ficha. Exportar CSV leva os cadastros filtrados para uma planilha." },
];

type Props = { ambiente: Ambiente; fechar: () => void };

export function Tour({ ambiente, fechar }: Props) {
  const [posicao, definir] = useState(0);
  const origem = useRef(location.hash);
  const origemY = useRef(window.scrollY);
  const destino = useRef(location.hash);
  const publico = ambiente === "publico";
  const previa = ambiente === "previa";
  const inicio: Passo = {
    rota: "", titulo: "Conheça o EJC 2027",
    texto: matchMedia("(max-width: 760px)").matches
      ? "Toque no ícone de menu, no canto superior esquerdo, para ver todas as telas. Avance para conhecer o calendário, as inscrições e a chamada pelo celular."
      : "O menu à esquerda leva às fichas, ao calendário e à chamada. No topo do menu lateral, use o botão para recolher a navegação e deixar só os ícones.",
  };
  const passos = [inicio, ...roteiro.filter((p) => {
    if (p.somentePrevia) return previa;
    if (publico) return p.amostra !== undefined || (p.rota === "calendario" && location.pathname === "/");
    return previa || p.rota !== "calendario";
  })];
  const passo = passos[posicao]!;
  const ultimo = posicao === passos.length - 1;
  const ilustracao = publico ? passo.amostra : undefined;

  function mudar(indice: number) {
    if (indice < 0 || indice >= passos.length) return;
    const proximo = passos[indice]!;
    const secao = publico && proximo.amostra !== undefined ? "" : proximo.rota;
    const hash = secao ? "#" + secao : origem.current;
    destino.current = hash;
    if (hash !== location.hash) location.replace(hash || "#");
    definir(indice);
    requestAnimationFrame(() => {
      const alvo = proximo.alvo || (secao === "calendario" ? "calendario" : "");
      if (alvo) document.getElementById(alvo)?.scrollIntoView({ block: "start" });
      else window.scrollTo(0, indice === 0 ? origemY.current : 0);
    });
  }

  function avancar() {
    if (!ultimo) return mudar(posicao + 1);
    mudar(0);
    fechar();
  }

  useEffect(() => {
    function trocar() {
      if (location.hash !== destino.current) fechar();
    }
    function tecla(e: KeyboardEvent) {
      if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || document.querySelector("dialog[open]")) return;
      if (document.querySelector(".sistema.com-gaveta")) return;
      if (e.key === "Escape") { fechar(); return; }
      if (e.target instanceof Element && e.target.closest("input,select,textarea,[contenteditable], [role=slider]")) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        mudar(posicao + (e.key === "ArrowRight" ? 1 : -1));
      }
    }
    window.addEventListener("hashchange", trocar);
    window.addEventListener("keydown", tecla);
    return () => {
      window.removeEventListener("hashchange", trocar);
      window.removeEventListener("keydown", tecla);
    };
  });

  return <section id="tour-projeto" className="guia-ejc" data-pagina={passo.rota} aria-labelledby="etapa-tour" aria-describedby="explicacao-tour">
    <div className="cabecalho-tour">
      <span><Compass size={17} /> Tour pelo projeto</span>
      <small>{posicao + 1} de {passos.length}</small>
      <button aria-label="Fechar tour" title="Fechar tour (Esc)" onClick={fechar}><X size={17} /></button>
    </div>
    <div className="trilha-tour" aria-label="Etapas do tour">
      {passos.map((item,i) => <button key={item.titulo} onClick={() => mudar(i)}
        aria-label={"Etapa " + (i+1) + " · " + item.titulo} title={item.titulo}
        aria-current={i === posicao ? "step" : undefined} className={i <= posicao ? "percorrida" : undefined} />)}
    </div>
    <div aria-live="polite" aria-atomic="true" className="conteudo-tour">
      <h2 id="etapa-tour">{passo.titulo}</h2>
      <p id="explicacao-tour">{passo.texto}</p>
      {previa && passo.rota === "frequencia" &&
        <p className="dica-tour">Selecione 2026 para ver os doze meses preenchidos.</p>}
      {previa && passo.rota === "qr" &&
        <button className="link testar-qr-tour" onClick={fechar}>Sair do tour e simular a leitura <ArrowRight size={15}/></button>}
      {ilustracao !== undefined && <ExemplosTour etapa={ilustracao} />}
    </div>
    <div className="controles-tour">
      {posicao > 0 && <button className="anterior-tour" onClick={() => mudar(posicao - 1)}><ArrowLeft size={15} />Voltar</button>}
      {!ultimo && <button className="pular-tour" onClick={fechar}>Pular tour</button>}
      <button className="acao" onClick={avancar}>
        {ultimo ? <>Concluir <Check size={16}/></> : <>Avançar <ArrowRight size={16}/></>}
      </button>
    </div>
  </section>;
}
