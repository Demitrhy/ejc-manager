import { useEffect, useState } from "react";
import { ArrowUpRight, ChevronRight, KeyRound, Pencil, Plus, Search, UserRoundPlus } from "lucide-react";
import { circulos, ehParticipante, funcoes, rotulos } from "../../shared/gestao";
import type { Detalhe, Painel, Resumo } from "../../shared/gestao";
import { Alerta, Circulo, Copiar, Modal } from "./Comum";
import { Formulario } from "./Cadastro";
import { api, mensagem, normalizar } from "./api";

type Props = {
  painel: Painel; atualizar: () => Promise<void>; inscricoes: boolean;
};
type Tela = "novo" | "editar" | "perfil" | "codigo";

function Perfil({ jovem, editar, codigo, painel }: {
  jovem: Detalhe; editar: () => void; codigo: () => void; painel: Painel;
}) {
  const local = jovem.endereco;
  const agora = new Date();
  const mesDia = String(agora.getMonth()+1).padStart(2,"0") + "-" + String(agora.getDate()).padStart(2,"0");
  const idade = agora.getFullYear() - Number(jovem.nascimento.slice(0,4)) - Number(mesDia < jovem.nascimento.slice(5));
  const participante = ehParticipante(jovem.situacao);
  return <>
    <div className="linha entre">
      <div><h3>{jovem.nome}</h3><p className="ajuda">{jovem.chamado} · {rotulos[jovem.situacao]}</p></div>
      <button className="secundario" onClick={editar}><Pencil size={16} />Editar</button>
    </div>
    <dl className="dados">
      <div><dt>Nascimento</dt><dd>{jovem.nascimento.split("-").reverse().join("/")} · {idade} {idade === 1 ? "ano" : "anos"}</dd></div>
      <div><dt>Telefone</dt><dd>{jovem.telefone}</dd></div>
      <div className="inteiro"><dt>Endereço</dt><dd>{local.rua}, {local.numero} {local.complemento} · {local.bairro} · {local.cidade}/{local.uf} · {local.cep}</dd></div>
      <div><dt>Comunidade</dt><dd>{jovem.comunidade}</dd></div>
      <div><dt>Pastorais</dt><dd>{jovem.pastorais.join(", ") || "Sem atuação"}</dd></div>
    </dl>
    <h3>Caminhada no EJC</h3>
    <ul className="trajetoria">
      {jovem.inscricoes.filter((i) => i.situacao !== "participou").reverse().map((i) =>
        <li key={i.ano}>{i.ano} · Inscrição · {rotulos[i.situacao]}</li>)}
      {participante && <li>{jovem.ano} · {painel.edicoes.find((e) => e.ano === jovem.ano)?.numero}º EJC · <Circulo cor={jovem.circulo} /></li>}
      {[...jovem.atuacoes].sort((a,b) => a.ano - b.ano).map((a,i) =>
        <li key={i}>{a.ano} · {funcoes[a.funcao]} {a.equipe && "· " + a.equipe}</li>)}
    </ul>
    {jovem.negativas.map((id) => <p key={id} className="ajuda">
      {id === "geral" ? "Coordenação Geral" : "Coordenação de equipe"} · Não
    </p>)}
    {jovem.situacao === "ativo" && <button className="acao" onClick={codigo}><KeyRound size={17} /> Código para presença</button>}
  </>;
}

function Credencial({ jovem, possui, gerado }: { jovem: Detalhe; possui: boolean; gerado: () => Promise<void> }) {
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState("");
  const [aguarde, setAguarde] = useState(false);
  async function emitir() {
    setAguarde(true);
    try {
      const { codigo } = await api<{ codigo: string }>("gestao/jovens/" + jovem.id + "/codigo", {});
      setCodigo(codigo);
      await gerado();
    } catch (e) { setErro(mensagem(e)); }
    finally { setAguarde(false); }
  }
  return (
    <>
      <h3>{jovem.nome}</h3>
      <p className="apoio">Confira a identidade do jovem. Entregue o código somente a ele.</p>
      {codigo ? <>
        <p>O código aparece uma única vez. Guarde-o para o primeiro acesso pelo QR Code.</p>
        <Copiar valor={codigo} titulo="Copiar código" />
      </> : <>
        {possui && <p>Ao gerar um novo código, o anterior e os acessos associados deixam de valer.</p>}
        <button className="acao" disabled={aguarde} onClick={() => void emitir()}><KeyRound size={17} />
          {possui ? "Substituir código" : "Gerar código pessoal"}
        </button>
      </>}
      <Alerta texto={erro} />
    </>
  );
}

export function Jovens({ painel, atualizar, inscricoes }: Props) {
  const [busca, setBusca] = useState("");
  const [ano, setAno] = useState("");
  const [cor, setCor] = useState("");
  const [situacao, setSituacao] = useState("");
  const [tela, setTela] = useState<Tela>();
  const [pessoa, setPessoa] = useState<Detalhe>();
  const [erro, setErro] = useState("");
  const aberta = painel.edicoes.find((e) => e.aberta);
  const titulo = inscricoes ? "Inscrições" : "Jovens";
  const termo = normalizar(busca);
  const resultados = painel.jovens.filter((j) =>
    inscricoes !== ehParticipante(j.situacao) && (!ano || j.ano === Number(ano)) &&
    (!situacao || j.situacao === situacao) && (!cor || (j.circulo ?? "pendente") === cor) &&
    normalizar([j.nome, j.chamado, j.finalTelefone, j.comunidade].join(" ")).includes(termo));
  const titulos = { novo: inscricoes ? "Nova inscrição" : "Cadastrar jovem", editar: "Editar cadastro", perfil: "Ficha do jovem", codigo: "Identificação pessoal" };

  async function abrir(item: Pick<Resumo,"id">) {
    setErro("");
    try {
      const dados = await api<Detalhe>("gestao/jovens/" + item.id);
      setPessoa(dados);
      setTela("perfil");
    } catch (erro) { setErro(mensagem(erro)); }
  }

  function salvo(id?: string) {
    setTela(undefined);
    if (location.hash.endsWith("/novo")) history.replaceState(null, "", location.hash.split("/")[0]);
    setBusca(""); setCor(""); setAno(""); setSituacao("");
    void atualizar().then(() => { if (id) void abrir({ id }); });
  }

  useEffect(() => {
    if (location.hash.endsWith("/novo")) setTela("novo");
    else {
      const id = location.hash.split("/")[1];
      if (id && painel.jovens.some((j) => j.id === id)) void abrir({ id });
    }
  }, []);
  return (
    <>
      <div className="cabecalho-secao">
        <h2>{titulo} <small>{resultados.length}</small></h2>
        <button className="acao" onClick={() => setTela("novo")}><Plus size={17} />{titulos.novo}</button>
      </div>
      {inscricoes && <div className="painel linha entre">
        <p>{aberta ? "Formulário público aberto para o " + aberta.numero + "º EJC." : "As inscrições pelo site estão fechadas."}</p>
        <a className="link" href="#edicoes">Gerenciar link <ArrowUpRight size={16} /></a>
      </div>}
      <section className="painel tabela-painel">
        <div className="filtros">
          <label className="pesquisa"><Search size={17} />
            <input type="search" placeholder="Nome, comunidade ou final do telefone" aria-label="Buscar jovem"
              value={busca} onChange={(e) => setBusca(e.target.value)} />
          </label>
          <select aria-label="Edição" value={ano} onChange={(e) => setAno(e.target.value)}>
            <option value="">Todas as edições</option>
            {painel.edicoes.map((e) => <option key={e.ano} value={e.ano}>{e.numero}º EJC · {e.ano}</option>)}
          </select>
          {!inscricoes && <select aria-label="Círculo" value={cor} onChange={(e) => setCor(e.target.value)}>
            <option value="">Todos os círculos</option>
            {circulos.map((v) => <option key={v}>{v}</option>)}<option value="pendente">Sem círculo</option>
          </select>}
          <select aria-label="Situação" value={situacao} onChange={(e) => setSituacao(e.target.value)}>
            <option value="">Todas as situações</option>
            {Object.entries(rotulos).filter(([id]) => id !== "participou" && inscricoes !== ehParticipante(id))
              .map(([id,nome]) => <option key={id} value={id}>{nome}</option>)}
          </select>
        </div>
        <Alerta texto={erro} />
        {!resultados.length ? <div className="vazio"><UserRoundPlus size={30} />
          <h3>{termo || cor || situacao || ano ? "Nenhum resultado com esses filtros" :
            inscricoes ? "Ainda não há inscrições" : "Cadastre o primeiro jovem"}</h3>
          <p>{inscricoes ? "Abra as inscrições em Edições ou registre a ficha pela equipe." : "Use o cadastro para manter o histórico do EJC e gerar o código de presença."}</p>
        </div> : <div className="rolagem"><table>
          <thead><tr><th>Nome</th><th>Edição</th><th>{inscricoes ? "Comunidade" : "Círculo"}</th>
            <th>Situação</th><th>{inscricoes ? "Pastoral" : "Código"}</th><th aria-label="Detalhes" /></tr></thead>
          <tbody>{resultados.map((j) => <tr key={j.id}>
            <td><button className="nome-jovem" onClick={() => void abrir(j)}>{j.nome}<small>{j.chamado} · tel. final {j.finalTelefone}</small></button></td>
            <td>{j.ano}</td><td>{inscricoes ? j.comunidade : <Circulo cor={j.circulo} />}</td>
            <td><span className={"selo " + j.situacao}>{rotulos[j.situacao]}</span></td>
            <td>{inscricoes ? (j.engajado ? "Sim" : "Não") : (j.comCodigo ? "Emitido" : "—")}</td>
            <td><button className="icone" aria-label={"Abrir ficha de " + j.nome} onClick={() => void abrir(j)}><ChevronRight size={18} /></button></td>
          </tr>)}</tbody>
        </table></div>}
      </section>
      {tela && <Modal largo={tela !== "codigo"} titulo={titulos[tela]} fechar={() => {
        if (location.hash.endsWith("/novo")) history.replaceState(null, "", location.hash.split("/")[0]);
        setTela(undefined);
      }}>
        {(tela === "novo" || tela === "editar") &&
          <Formulario edicoes={painel.edicoes} painel={painel} inscricao={inscricoes}
            atual={tela === "editar" ? pessoa : undefined} concluir={salvo} />}
        {tela === "perfil" && pessoa && <Perfil jovem={pessoa} painel={painel}
          editar={() => setTela("editar")} codigo={() => setTela("codigo")} />}
        {tela === "codigo" && pessoa && <Credencial jovem={pessoa} gerado={atualizar}
          possui={!!painel.jovens.find((j) => j.id === pessoa.id)?.comCodigo} />}
      </Modal>}
    </>
  );
}
