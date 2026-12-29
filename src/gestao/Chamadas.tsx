import { useState } from "react";
import { Check, CircleCheck, Lock, Printer, QrCode, RefreshCw, Search } from "lucide-react";
import { Cartaz, linkChamada } from "./Cartaz";
import { circulos, cores } from "../../shared/gestao";
import type { Evento, Esperado, Painel } from "../../shared/gestao";
import { formatarData } from "../datas";
import { Alerta, Circulo, Copiar, Modal } from "./Comum";
import { api, hora, mensagem, normalizar, percentual } from "./api";
import { listaEvento } from "./Indicadores";

function Poster({ evento, fechar }: { evento: Evento; fechar: () => void }) {
  const [pronto, setPronto] = useState(false);
  const previa = import.meta.env.MODE === "previa";
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  return (
    <Modal titulo="QR Code de entrada" fechar={fechar}>
      <Cartaz evento={evento} pronto={setPronto} />
      {previa ? <>
        <a className="acao preencher" onClick={fechar} href={"#qr/" + evento.id}>
          <QrCode size={17} /> Simular leitura pelo celular
        </a>
        {(local || location.protocol === "file:") && <p className="nota-form">Esta prévia está neste computador. Para abrir o QR em outro celular, use um endereço acessível pela rede.</p>}
      </> : <>
        {local && <p className="nota-form">O endereço local só funciona neste computador. Gere o cartaz no site publicado para os celulares.</p>}
        <Copiar valor={linkChamada(evento)} />
      </>}
      <button className="acao preencher" disabled={!pronto} onClick={() => window.print()}>
        <Printer size={16} />Imprimir cartaz
      </button>
    </Modal>
  );
}

function Participacao({ lista }: { lista: Esperado[] }) {
  const registros = lista.filter((j) => j.registrado).sort((a,b) => b.registrado! - a.registrado!);
  const grupos = [...circulos, null].map((cor) => ({ cor, pessoas: lista.filter((j) => j.circulo === cor) }));
  return <>
    <div className="indicadores pequenos">
      {[["Jovens esperados", lista.length], ["Presentes", registros.length], ["Sem registro", lista.length - registros.length],
        ["Participação", percentual(registros.length, lista.length)]].map(([titulo, valor]) =>
        <div key={titulo} className="painel"><span>{titulo}</span><strong>{valor}</strong></div>)}
    </div>
    <div className="duas">
      <div className="painel">
        <h3>Por círculo</h3>
        {grupos.filter((g) => g.cor || g.pessoas.length).map(({ cor, pessoas }) => {
          const total = pessoas.filter((j) => j.registrado).length;
          return <div className="distribuicao" key={cor ?? "pendente"}>
            <span>{cor ?? "Pendente"}</span>
            <div><i style={{ background: cor ? cores[cor] : "#87938e", width: total / (pessoas.length || 1) * 100 + "%" }} /></div>
            <small>{total} de {pessoas.length}</small><b>{percentual(total,pessoas.length)}</b>
          </div>;
        })}
      </div>
      <section className="painel">
        <h3>Últimas presenças</h3>
        {!registros.length && <p className="ajuda">As confirmações vão aparecer aqui.</p>}
        {registros.slice(0,5).map((j) => <div key={j.id} className="recente">
          <CircleCheck size={16} /> <strong>{j.chamado}</strong><Circulo cor={j.circulo} /><span>{hora(j.registrado!)}</span>
        </div>)}
      </section>
    </div>
  </>;
}

type Props = { painel: Painel; evento: Evento; atualizar: () => Promise<void> };

export function Chamadas({ painel, evento, atualizar }: Props) {
  const [modal, setModal] = useState<"abrir" | "fechar" | "qr">();
  const [recepcao, selecionar] = useState<Esperado>();
  const [horas, setHoras] = useState(4);
  const [erro, setErro] = useState("");
  const [busca, setBusca] = useState("");
  const [cor, setCor] = useState("");
  const [edicao, setEdicao] = useState("");
  const [filtro, setFiltro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [ultima, setUltima] = useState("");
  const lista = listaEvento(painel, evento);
  const selecionado = recepcao && lista.find((j) => j.id === recepcao.id);
  const ativos = painel.jovens.filter((j) => j.situacao === "ativo" && j.ano <= Number(evento.data.slice(0,4)));
  const filtrados = lista.filter((j) =>
    normalizar(j.nome + " " + j.chamado).includes(normalizar(busca)) &&
    (!cor || cor === (j.circulo ?? "pendente")) && (!edicao || Number(edicao) === j.ano) &&
    (!filtro || (filtro === "presente") === !!j.registrado));

  async function executar(acao: "abrir" | "fechar" | "recepcao", pessoa?: Esperado) {
    setErro(""); setOcupado(true); setUltima("");
    try {
      if (pessoa) {
        const r = await api<{ registrado: number }>("gestao/recepcao", { token: evento.token, jovem: pessoa.id });
        selecionar(undefined);
        setUltima(pessoa.chamado + " · Presença confirmada às " + hora(r.registrado));
      } else {
        await api("gestao/" + acao, acao === "abrir" ? { id: evento.id, horas } : { id: evento.id, token: evento.token });
        setModal(acao === "abrir" ? "qr" : undefined);
      }
      await atualizar();
    } catch (e) { setErro(mensagem(e)); }
    finally { setOcupado(false); }
  }

  const fechar = () => { if (!ocupado) { selecionar(undefined); setModal(undefined); setErro(""); } };
  return <>
    <div className="cabecalho-secao">
      <select aria-label="Encontrão" className="escolha-evento" value={evento.id}
        onChange={(e) => { location.hash = "presencas/" + e.target.value; }}>
        {painel.eventos.map((e) => <option key={e.id} value={e.id}>
          Encontrão de {formatarData(e.data).mes} · {e.data.split("-").reverse().join("/")}
        </option>)}
      </select>
      <div className="linha">
        <button className="icone" aria-label="Atualizar chamada" title="Atualizar chamada" onClick={() => void atualizar()}><RefreshCw size={17} /></button>
        {evento.aberta ? <>
          <button className="secundario" onClick={() => setModal("fechar")}><Lock size={16} />Encerrar</button>
          <button className="acao" onClick={() => setModal("qr")}><QrCode size={17} /> Exibir QR Code</button></> :
          <button className="acao" disabled={evento.situacao === "cancelado"} onClick={() => setModal("abrir")}>
            <QrCode size={17} />{evento.iniciado ? "Reabrir frequência" : "Abrir frequência"}
          </button>}
      </div>
    </div>
    <p className="apoio">{evento.aberta ? "Frequência aberta até " + hora(evento.limite!) + " · Atualização a cada 15 segundos" :
      evento.iniciado ? "Frequência encerrada" : "A frequência está fechada."}</p>
    {!modal && !recepcao && <Alerta texto={erro} />}
    {!evento.iniciado ? <section className="painel vazio"><QrCode size={35} />
      <h3>{ativos.length} jovens ativos na lista inicial</h3>
      <p>Confira os cadastros e entregue os códigos pessoais antes de abrir a entrada.</p>
      <a className="secundario" href="#jovens">Ver jovens</a></section> :
      <>
        <Participacao lista={lista} />
        <section className="painel tabela-painel">
          <h3>Lista da recepção</h3>
          <div className="filtros">
            <label className="pesquisa"><Search size={16} />
              <input type="search" aria-label="Buscar por nome" placeholder="Nome ou apelido" value={busca} onChange={(e) => setBusca(e.target.value)} /></label>
            <select aria-label="Edição" value={edicao} onChange={(e) => setEdicao(e.target.value)}>
              <option value="">Todas as edições</option>{painel.edicoes.map((ed) => <option key={ed.ano} value={ed.ano}>{ed.numero}º EJC</option>)}
            </select>
            <select aria-label="Círculo" value={cor} onChange={(e) => setCor(e.target.value)}>
              <option value="">Todos os círculos</option>{circulos.map((cor) => <option key={cor}>{cor}</option>)}<option value="pendente">Sem círculo</option>
            </select>
            <select aria-label="Presença" value={filtro} onChange={(e) => setFiltro(e.target.value)}>
              <option value="">Todos</option><option value="presente">Presentes</option>
              <option value="pendente">{evento.aberta ? "Sem registro" : "Ausentes"}</option>
            </select>
          </div>
          {ultima && <p className="sucesso" role="status">{ultima}</p>}
          {filtrados.length === 0 ? <p className="ajuda">Nenhum jovem encontrado nesta lista.</p> :
            <div className="rolagem"><table>
              <thead><tr><th>Jovem</th><th>Círculo</th><th>Registro</th><th>Presença</th></tr></thead>
              <tbody>{filtrados.map((j) => <tr key={j.id}>
                <td>{j.nome}<small>EJC · {j.ano}</small></td><td><Circulo cor={j.circulo} /></td>
                <td>{j.registrado ? hora(j.registrado) + (j.origem === "qr" ? " · QR" : " · Recepção") : "—"}</td>
                <td>{j.registrado ? <span className="selo"><Check size={13} /> Presente</span> :
                  !evento.aberta ? "Ausente" : <button className="secundario" disabled={ocupado}
                    onClick={() => { setErro(""); selecionar(j); }}>
                    Confirmar na recepção
                  </button>}</td>
              </tr>)}</tbody>
            </table></div>}
        </section>
      </>}
    {recepcao && <Modal titulo="Confirmar presença?" fechar={fechar}>
      <div className="presenca-pessoa">
        <span aria-hidden="true">{recepcao.nome.trim().split(/\s+/).slice(0,2).map((parte) => parte[0]).join("").toUpperCase()}</span>
        <div><h3>{recepcao.nome}</h3>
          <p>EJC {recepcao.ano} · <Circulo cor={recepcao.circulo} /></p></div>
      </div>
      <p>Encontrão de <strong>{evento.data.split("-").reverse().join("/")}</strong> · Recepção</p>
      <Alerta texto={erro} />
      <div className="botoes">
        <button className="secundario" autoFocus disabled={ocupado} onClick={fechar}>Cancelar</button>
        <button className="acao" disabled={ocupado || !evento.aberta || !selecionado || !!selecionado.registrado}
          onClick={() => void executar("recepcao", recepcao)}><Check size={17}/>{ocupado ? "Registrando…" : "Confirmar presença"}</button>
      </div>
      {!evento.aberta ? <p role="status">A chamada foi encerrada.</p> :
        !selecionado ? <p role="status">Atualize a lista da recepção.</p> : selecionado.registrado ? <p role="status">Presença já registrada.</p> : null}
    </Modal>}
    {modal === "abrir" && <Modal titulo="Abrir frequência" fechar={fechar}>
      <form onSubmit={(e) => { e.preventDefault(); void executar("abrir"); }}>
        <p>{formatarData(evento.data).extensa} · {evento.iniciado && lista.length ? lista.length + " jovens da chamada original." : ativos.length + " jovens ativos."}</p>
        <p className="ajuda">A abertura começa agora e preserva a edição e o círculo de cada jovem desta lista.</p>
        <label>Duração em horas<input required min={1} max={12} type="number" value={horas || ""} onChange={(e) => setHoras(Number(e.target.value))} /></label>
        <Alerta texto={erro} />
        <button className="acao preencher" disabled={ocupado || (!lista.length && !ativos.length)}>Abrir e gerar QR Code</button>
      </form>
    </Modal>}
    {modal === "fechar" && <Modal titulo="Encerrar frequência?" fechar={fechar}>
      <p>O QR Code atual vai expirar e os registros pendentes serão contabilizados como ausências.</p>
      <Alerta texto={erro} />
      <div className="botoes"><button className="secundario" onClick={fechar}>Voltar</button>
        <button className="acao" disabled={ocupado} onClick={() => void executar("fechar")}>Encerrar frequência</button></div>
    </Modal>}
    {modal === "qr" && evento.token && <Poster evento={evento} fechar={fechar} />}
  </>;
}
