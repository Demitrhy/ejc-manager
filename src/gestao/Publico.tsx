import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Church, LockKeyhole, UserRound } from "lucide-react";
import type { FormEvent, ReactNode } from "react";
import type { Edicao, Entrada } from "../../shared/gestao";
import { formatarData } from "../datas";
import { Alerta, Circulo, Marca } from "./Comum";
import { Navegacao } from "./Navegacao";
import { Formulario } from "./Cadastro";
import { api, hora, mensagem } from "./api";

function Publico({ children, compacto = false, cabecalho = false }: { children: ReactNode; compacto?: boolean; cabecalho?: boolean }) {
  return (
    <main className="portal">
      {cabecalho && <div className="topo-portal"><Marca /><a href="/"><ArrowLeft size={16} /> Calendário</a></div>}
      <section className={"papel" + (compacto ? " estreito" : "")}>{children}</section>
    </main>
  );
}

export function Acesso({ entrar, expirou }: { entrar: () => void; expirou: boolean }) {
  const [erro, setErro] = useState(expirou ? "Sua sessão expirou. Entre novamente." : "");
  const [ocupado, setOcupado] = useState(false);
  async function autenticar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setOcupado(true);
    try {
      await api("sessao", { chave: new FormData(e.currentTarget).get("chave") });
      entrar();
    } catch (erro) {
      setErro(mensagem(erro));
    } finally { setOcupado(false); }
  }
  return (
    <Publico compacto>
      <span className="simbolo"><LockKeyhole size={26} /></span>
      <h1>Área da equipe</h1>
      <p className="apoio">Gestão de jovens e frequência dos Encontrões.</p>
      <form onSubmit={autenticar}>
        <label>Chave de acesso
          <input autoComplete="current-password" type="password" name="chave" autoFocus required />
        </label>
        {import.meta.env.DEV && <p className="ajuda dica-local">
          Acesso local · Abra <code>.dev.vars</code> na raiz do projeto. Copie o valor que aparece depois de <code>EJC_ADMIN_SECRET=</code>.
        </p>}
        <Alerta texto={erro} />
        <button className="acao" disabled={ocupado}>{ocupado ? "Entrando…" : "Entrar na gestão"}</button>
      </form>
      {import.meta.env.DEV && <a className="secundario previa-local" href="/previa.html#inicio">Explorar painel com dados fictícios</a>}
    </Publico>
  );
}

export function Inscricao() {
  const [edicoes, setEdicoes] = useState<Edicao[]>();
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState(false);
  useEffect(() => {
    api<Edicao[]>("inscricoes").then(setEdicoes).catch((e) => setErro(mensagem(e)));
  }, []);
  const ficha = (
    <Publico compacto={sucesso || !edicoes?.length}>
      <p className="legenda">Paróquia Nossa Senhora da Assunção</p>
      <h1>{sucesso ? "Ficha recebida" : "Inscrição para o EJC"}</h1>
      <Alerta texto={erro} />
      {sucesso ? <><CheckCircle2 className="positivo" size={42} />
        {import.meta.env.MODE === "previa"
          ? <p>Inscrição simulada. Veja a ficha na lista de inscrições da equipe.</p>
          : <p>Agradecemos sua inscrição! A equipe de Fichas vai avaliar sua inscrição e entrar em contato.</p>}
        {import.meta.env.MODE === "previa" && <a className="acao" href="#inscricoes">Ver inscrições</a>}
        <a className="acao" href="/">Voltar ao calendário</a></> :
        edicoes?.length ? <Formulario edicoes={edicoes} inscricao concluir={() => setSucesso(true)} /> :
        !erro && <p role="status">{edicoes ? "As inscrições estão fechadas. Acompanhe a divulgação da próxima edição pela paróquia." : "Consultando inscrições…"}</p>}
      {import.meta.env.DEV && edicoes?.length === 0 &&
        <a className="acao" href="/previa.html#inscricao">Ver ficha de demonstração</a>}
    </Publico>
  );
  return import.meta.env.MODE === "previa" ? ficha : <Navegacao ambiente="publico">{ficha}</Navegacao>;
}

export function Presenca({ eventoDemo, codigoDemo, atualizar }: { eventoDemo?: string; codigoDemo?: string; atualizar?: () => void } = {}) {
  const token = eventoDemo ?? window.location.hash.slice(1);
  const [entrada, setEntrada] = useState<Entrada>();
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [lembrar, setLembrar] = useState(false);
  const [codigo, setCodigo] = useState("");
  const cartao = entrada?.cartao;

  async function operar(acao: "iniciar" | "identificar" | "confirmar" | "sair") {
    setErro("");
    setOcupado(true);
    try {
      if (acao === "sair") {
        await api("presenca", {}, "DELETE");
        setLembrar(false);
        setCodigo("");
        setEntrada((antes) => antes && { ...antes, cartao: null });
      } else if (acao === "confirmar") {
        const { registrado } = await api<{ registrado: number }>("presenca/confirmar", { token });
        atualizar?.();
        setEntrada((antes) => antes?.cartao ? { ...antes, cartao: { ...antes.cartao, registrado } } : antes);
      } else {
        setEntrada(acao === "identificar"
          ? await api<Entrada>("presenca/identificar", { token, codigo, lembrar })
          : await api<Entrada>("presenca", { token }));
        setCodigo("");
      }
    } catch (erro) { setErro(mensagem(erro)); }
    finally { setOcupado(false); }
  }

  useEffect(() => {
    if (token) void operar("iniciar");
    else setErro("Leia o QR Code da recepção para identificar o Encontrão.");
    if (eventoDemo) return;
    const novoEvento = () => location.reload();
    window.addEventListener("hashchange", novoEvento);
    return () => window.removeEventListener("hashchange", novoEvento);
  }, [token, eventoDemo]);

  return (
    <Publico compacto cabecalho={import.meta.env.MODE !== "previa"}>
      <Church size={32} className="positivo" />
      <h1>Encontrão dos Jovens</h1>
      {entrada && <p className="apoio">{formatarData(entrada.data).extensa} de {entrada.data.slice(0, 4)}</p>}
      <Alerta texto={erro} />
      {!entrada ? erro ? <button className="secundario" onClick={() => location.reload()}>Atualizar página</button>
        : <p>Consultando a frequência…</p> : !entrada.aberta ? <p>Frequência fechada. Procure a recepção.</p> :
        !cartao ? (
          <form onSubmit={(e) => { e.preventDefault(); void operar("identificar"); }}>
            <label>Seu código pessoal
              <input autoComplete="off" autoCapitalize="characters" placeholder="XXXX XXXX XXXX" required
                value={codigo.replace(/(.{4})(?=.)/g, "$1 ")} maxLength={14}
                onChange={(e) => setCodigo(e.target.value.toUpperCase().replace(/[^A-Z2-9]/g,"").slice(0,12))} />
            </label>
            {codigoDemo && <button className="link" type="button" onClick={() => setCodigo(codigoDemo)}>
              Usar código de exemplo
            </button>}
            <label className="opcao"><input type="checkbox" checked={lembrar} onChange={(e) => setLembrar(e.target.checked)} />
              Lembrar de mim neste celular</label>
            <button className="acao" disabled={ocupado || codigo.length !== 12}>Conferir meus dados</button>
            <p className="ajuda">Primeiro acesso? Peça seu código à recepção. Em celular compartilhado, troque de conta ao concluir.</p>
          </form>
        ) : (
          <div className="cartao-jovem">
            <span className="simbolo">{cartao.registrado ? <CheckCircle2 /> : <UserRound />}</span>
            <h2>Olá, {cartao.chamado}!</h2>
            <span>Círculo <Circulo cor={cartao.circulo} /></span>
            <p>{cartao.numero}º EJC · {cartao.ano}</p>
            {cartao.registrado ? <p className="sucesso" role="status">Presença confirmada às {hora(cartao.registrado)}</p>
              : <button className="acao" disabled={ocupado} onClick={() => void operar("confirmar")}>
                <CheckCircle2 size={18} /> Confirmar minha presença
              </button>}
            <button className="link" disabled={ocupado} onClick={() => void operar("sair")}>Sair e trocar de pessoa</button>
          </div>
        )}
    </Publico>
  );
}
