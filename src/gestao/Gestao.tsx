import { useCallback, useEffect, useRef, useState } from "react";
import { CalendarDays, UsersRound } from "lucide-react";
import type { Painel } from "../../shared/gestao";
import { Acesso } from "./Publico";
import { Alerta } from "./Comum";
import { Visao, Frequencia } from "./Indicadores";
import { Jovens } from "./Jovens";
import { Edicoes } from "./Edicoes";
import { Turma } from "./Turma";
import { Chamadas } from "./Chamadas";
import { Navegacao, secoes } from "./Navegacao";
import { api, ErroAPI, mensagem } from "./api";

function rotaAtual() {
  const [pagina, item] = location.hash.slice(1).split("/");
  const secao = secoes.find((s) => s.rota === (pagina === "inscricoes" ? "jovens" : pagina)) ?? secoes[0]!;
  return { ...secao, item };
}

export default function Gestao() {
  const [rota, setRota] = useState(rotaAtual);
  const [painel, setPainel] = useState<Painel>();
  const [ano, setAno] = useState<number>();
  const [erro, setErro] = useState("");
  const [login, setLogin] = useState(false);
  const [expirou, setExpirou] = useState(false);
  const revisao = useRef(0);
  const autenticado = !!painel;

  const atualizar = useCallback(async () => {
    const pedido = ++revisao.current;
    try {
      const dados = await api<Painel>("gestao/painel" + (ano ? "?ano=" + ano : ""));
      if (pedido !== revisao.current) return;
      setPainel(dados);
      setLogin(false);
      setErro("");
    } catch (e) {
      if (pedido !== revisao.current) return;
      if (e instanceof ErroAPI && (e.status === 401 || e.status === 503)) {
        setLogin(true);
        setPainel(undefined);
      }
      else setErro(mensagem(e));
    }
  }, [ano]);

  useEffect(() => {
    const trocar = () => { setRota(rotaAtual()); window.scrollTo(0,0); };
    const encerrar = () => {
      revisao.current++;
      setPainel(undefined);
      setLogin(true);
      setExpirou(autenticado);
    };
    window.addEventListener("hashchange", trocar);
    window.addEventListener("ejc-expirou", encerrar);
    return () => {
      window.removeEventListener("hashchange", trocar);
      window.removeEventListener("ejc-expirou", encerrar);
    };
  }, [autenticado]);
  useEffect(() => { void atualizar(); }, [atualizar]);

  const abertas = painel?.eventos.some((e) => e.aberta);
  useEffect(() => {
    if (!abertas) return;
    const id = window.setInterval(() => { if (!document.hidden) void atualizar(); }, 15000);
    return () => clearInterval(id);
  }, [abertas, atualizar]);

  async function sair() {
    try {
      await api("sessao", {}, "DELETE");
      location.replace("/");
    } catch (e) { setErro(mensagem(e)); }
  }

  if (login) return <Navegacao ambiente="publico">
    <Acesso expirou={expirou} entrar={() => { setExpirou(false); void atualizar(); }} />
  </Navegacao>;
  if (!painel) return <div className="aviso" role="status">{erro ?
    <><Alerta texto={erro} /><button className="acao" onClick={() => void atualizar()}>Tentar novamente</button></>
    : "Carregando gestão…"}</div>;

  const edicao = painel.edicoes.find((ed) => ed.ano === Number(rota.item))
    ?? painel.edicoes.find((ed) => ed.ano === painel.gestao)
    ?? painel.edicoes[0];
  const referencia = ano ?? painel.gestao;
  const anos = painel.edicoes.map((ed) => ed.ano).filter((ano) => ano >= 2000);
  const selecionado = painel.eventos.find((e) => e.id === Number(rota.item))
    ?? painel.eventos.find((e) => e.aberta)
    ?? painel.eventos.find((e) => e.data >= new Date().toISOString().slice(0,10))
    ?? painel.eventos.at(-1);
  const tela = (
    <div className="gestao">
      <main>
        <div className="topo-gestao">
          <div><p className="legenda">Equipe Dirigente · Gestão {painel.gestao}</p><h1>{rota.titulo}</h1></div>
          {["inicio", "presencas", "frequencia"].includes(rota.rota) &&
            <label className="ano"><CalendarDays size={17} />
              <select value={referencia} aria-label="Ano dos Encontrões"
                onChange={(e) => { setAno(Number(e.target.value)); location.hash = rota.rota; }}>
                {anos.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
            </label>}
          {rota.rota === "circulos" && edicao && <label className="ano"><CalendarDays size={17} />
            <select aria-label="Edição dos círculos" value={edicao.ano}
              onChange={(e) => { location.hash = "circulos/" + e.target.value; }}>
              {painel.edicoes.map((ed) => <option key={ed.ano} value={ed.ano}>{ed.numero}º EJC · {ed.ano}</option>)}
            </select>
          </label>}
          {rota.rota === "inicio" && <a className="acao" href="#jovens/novo"><UsersRound size={17} />Cadastrar jovem</a>}
        </div>
        <Alerta texto={erro} />
        {rota.rota === "inicio" && <Visao painel={painel} ano={referencia} />}
        {rota.rota === "jovens" &&
          <Jovens key={location.hash} painel={painel} atualizar={atualizar} />}
        {rota.rota === "circulos" && (edicao ? <Turma key={location.hash} painel={painel} edicao={edicao} atualizar={atualizar} />
          : <a href="#edicoes" className="acao">Cadastrar a primeira edição</a>)}
        {rota.rota === "edicoes" && <Edicoes key={location.hash} ano={Number(rota.item)} painel={painel} atualizar={atualizar} />}
        {rota.rota === "presencas" && (selecionado ?
          <Chamadas key={selecionado.id} painel={painel} evento={selecionado} atualizar={atualizar} /> :
          <section className="painel"><h3>Sem Encontrões neste ano</h3>
            <p>Escolha um ano com datas disponíveis ou cadastre outra edição.</p></section>)}
        {rota.rota === "frequencia" && <Frequencia painel={painel} />}
      </main>
    </div>
  );
  return import.meta.env.MODE === "previa" ? tela :
    <Navegacao ambiente="gestao" sair={() => void sair()}>{tela}</Navegacao>;
}
