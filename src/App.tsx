import type { ReactNode } from "react";
import { Navegacao } from "./gestao/Navegacao";
import { useEffect, useState } from "react";
import {
  QrCode, PlayCircle, ArrowRight, CalendarDays, ChevronRight, Download, LayoutGrid, List, RefreshCw,
} from "lucide-react";
import type { Calendario, Encontrao } from "../shared/calendario";
import { baixarAgenda } from "./agenda";
import { formatarData, proximoEncontro } from "./datas";
import { Detalhes } from "./Detalhes";

type Estado =
  | { fase: "carregando" }
  | { fase: "falha" }
  | { fase: "pronto"; calendario: Calendario };

function useCalendario(modelo?: Calendario) {
  const [estado, setEstado] = useState<Estado>(modelo ? { fase: "pronto", calendario: modelo } : { fase: "carregando" });
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    if (modelo) return;
    const requisicao = new AbortController();
    async function carregar() {
      try {
        const resposta = await fetch("/api/encontroes?ano=2027", { signal: requisicao.signal });
        if (!resposta.ok) throw new Error("Calendário indisponível");
        const calendario: Calendario = await resposta.json();
        setEstado({ fase: "pronto", calendario });
      } catch {
        if (!requisicao.signal.aborted) setEstado({ fase: "falha" });
      }
    }
    void carregar();
    return () => requisicao.abort();
  }, [tentativa, modelo]);

  function recarregar() {
    setEstado({ fase: "carregando" });
    setTentativa((atual) => atual + 1);
  }
  return { estado, recarregar };
}

function Destaque({ evento, abrir, cartaz }: { evento?: Encontrao; abrir: () => void; cartaz?: () => void }) {
  if (!evento) {
    return (
      <section className="destaque">
        <p className="rotulo">EJC 2027</p>
        <h1>Encontrões do ano</h1>
        <p>Confira o calendário da paróquia.</p>
      </section>
    );
  }

  const { extensa, semana } = formatarData(evento.data);
  return (
    <section className="destaque" aria-labelledby="proximo">
      <p className="rotulo" id="proximo"><span /> Próximo Encontrão</p>
      <h1><time dateTime={evento.data}>{extensa}</time></h1>
      <p className="resumo">
        <CalendarDays size={19} /> <span>{semana}</span>
        <span className="ponto" aria-hidden="true" />
        {cartaz && evento.horario ? evento.horario + " · " + evento.local : evento.situacao === "previsto" ? "Data prevista" : "Data confirmada"}
      </p>
      <div className="atalhos-destaque">
        <button className="acao" onClick={abrir}>Ver detalhes <ArrowRight size={18} /></button>
        {cartaz && <button className="acao abrir-qr" onClick={cartaz}><QrCode size={18}/> Ver QR Code</button>}
      </div>
    </section>
  );
}

type Previa = { calendario: Calendario; cartaz: () => void; acompanhamento: ReactNode; cadastros: ReactNode };

function Programacao({ calendario, previa }: { calendario: Calendario; previa?: Previa }) {
  const [lista, setLista] = useState(false);
  const [selecao, setSelecao] = useState<Encontrao>();
  const { ano, encontroes } = calendario;
  const proximo = previa ? encontroes[0] : proximoEncontro(encontroes);

  return (
    <>
      <Destaque evento={proximo} abrir={() => setSelecao(proximo)} cartaz={previa?.cartaz} />
      {previa?.acompanhamento}
      <section className="agenda" aria-labelledby="calendario">
        <div className="barra">
          <h2 id="calendario">Encontrões de {ano}</h2>
          <div className="alternar" role="group" aria-label="Visualização do calendário">
            <button aria-pressed={!lista} onClick={() => setLista(false)} aria-label="Grade">
              <LayoutGrid size={17} /><span>Grade</span>
            </button>
            <button aria-pressed={lista} onClick={() => setLista(true)} aria-label="Lista">
              <List size={18} /><span>Lista</span>
            </button>
          </div>
        </div>
        {encontroes.length === 0 ? (
          <p role="status">A paróquia ainda vai divulgar as datas deste ano.</p>
        ) : (
          <ul className={lista ? "eventos lista" : "eventos"}>
            {encontroes.map((evento) => {
              const { dia, mes, semana } = formatarData(evento.data);
              const destaque = evento.id === proximo?.id;
              return (
                <li key={evento.id}>
                  <button
                    className={destaque ? "evento proximo" : "evento"}
                    onClick={() => setSelecao(evento)}
                    aria-haspopup="dialog"
                  >
                    <time dateTime={evento.data}>{dia}</time>
                    <span className="mes">
                      <strong>{mes}</strong>
                      <span>{semana}</span>
                    </span>
                    {destaque && <span className="marcador">Próximo</span>}
                    {evento.situacao === "cancelado" && <span className="cancelado">Cancelado</span>}
                    <ChevronRight className="seta" size={18} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {encontroes.some((evento) => evento.situacao === "previsto") && (
          <p className="nota">As datas previstas podem mudar conforme a programação da paróquia.</p>
        )}
      </section>
      {selecao && <Detalhes evento={selecao} fechar={() => setSelecao(undefined)} />}
    </>
  );
}

export function App({ previa }: { previa?: Previa } = {}) {
  const { estado, recarregar } = useCalendario(previa?.calendario);
  const calendario = estado.fase === "pronto" ? estado.calendario : undefined;
  useEffect(() => {
    if (calendario && location.hash === "#calendario") document.getElementById("calendario")?.scrollIntoView();
  }, [calendario]);
  const disponiveis = calendario?.encontroes.filter((e) => e.situacao !== "cancelado") ?? [];

  const pagina = (
    <div className="pagina">
      {import.meta.env.DEV && !previa && <a href="/previa.html" className="atalho-previa">
        <PlayCircle size={16} /> Abrir demonstração com dados fictícios
      </a>}
      <main>

        {estado.fase === "carregando" && <p className="aviso" role="status">Carregando calendário…</p>}
        {estado.fase === "falha" && (
          <section className="aviso" role="alert">
            <h1>O calendário está indisponível.</h1>
            <button className="acao" onClick={recarregar}>
              <RefreshCw size={17} /> Tentar novamente
            </button>
          </section>
        )}
        {calendario && <Programacao calendario={calendario} previa={previa} />}
        {disponiveis.length > 0 && <button className="baixar rodape-calendario" onClick={() => baixarAgenda(disponiveis, "ejc-2027")}><Download size={17} /> Baixar calendário</button>}
        {previa?.cadastros}
      </main>
    </div>
  );
  return previa ? pagina : <Navegacao ambiente="publico">{pagina}</Navegacao>;
}
