import { useEffect, useState } from "react";
import { ChevronRight, KeyRound, Pencil, Plus, Search, UserRoundPlus } from "lucide-react";
import { circulos, ehParticipante, funcoes, rotulos } from "../../shared/gestao";
import type { Detalhe, Painel, Resumo } from "../../shared/gestao";
import { Alerta, Circulo, Copiar, Modal } from "./Comum";
import { Formulario } from "./Cadastro";
import { ImagemPerfil } from "./FotoPerfil";
import { api, mensagem, normalizar } from "./api";

type Props = {
  painel: Painel; atualizar: () => Promise<void>;
};
type Tela = "participacao" | "novo" | "editar" | "perfil" | "codigo";

function Perfil({ jovem, editar, participacao, codigo, painel }: {
  jovem: Detalhe; editar: () => void; participacao: () => void; codigo: () => void; painel: Painel;
}) {
  const local = jovem.endereco;
  const agora = new Date();
  const mesDia = String(agora.getMonth()+1).padStart(2,"0") + "-" + String(agora.getDate()).padStart(2,"0");
  const idade = agora.getFullYear() - Number(jovem.nascimento.slice(0,4)) - Number(mesDia < jovem.nascimento.slice(5));
  const participante = ehParticipante(jovem.situacao);
  return <>
    <div className="linha entre">
      <div className="identidade-perfil">
        <ImagemPerfil nome={jovem.nome} valor={jovem.perfil}/>
        <div><h3>{jovem.nome}</h3><p className="ajuda">{jovem.chamado} · {rotulos[jovem.situacao]}</p></div>
      </div>
      <button className="secundario" onClick={editar}><Pencil size={16} />Editar</button>
    </div>
    <dl className="dados">
      <div><dt>Nascimento</dt><dd>{jovem.nascimento.split("-").reverse().join("/")} · {idade} {idade === 1 ? "ano" : "anos"}</dd></div>
      <div><dt>Telefone</dt><dd>{jovem.telefone}</dd></div>
      <div className="inteiro"><dt>Endereço</dt><dd>{local.rua}, {local.numero} {local.complemento} · {local.bairro} · {local.cidade}/{local.uf} · {local.cep}</dd></div>
      <div><dt>Comunidade</dt><dd>{jovem.comunidade}</dd></div>
      <div><dt>Pastorais</dt><dd>{jovem.pastorais.join(", ") || "Sem atuação"}</dd></div>
    </dl>
    <div className="linha entre">
      <h3>Caminhada no EJC</h3>
      <button className="secundario" onClick={participacao}>{participante ? "Participação e histórico" : "Avaliar inscrição"}</button>
    </div>
    {jovem.circulo ? <>
      <a className="link atalho-grupos" href={"#circulos/" + jovem.ano + "/" + jovem.circulo}>
        Ver círculo e liderança <ChevronRight size={15}/>
      </a>
      <p className="ajuda">Círculo {jovem.circulo} · {painel.grupos
        .filter((g) => g.ano === jovem.ano && g.cor === jovem.circulo)
        .map((g) => painel.jovens.find((j) => j.id === g.responsavel)?.nome).join(" · ") || "Aguardando liderança"}</p>
    </> : <button className="link atalho-grupos" onClick={participacao}>Informar círculo e líderes <ChevronRight size={15}/></button>}
    <ul className="trajetoria">
      {jovem.inscricoes.filter((i) => i.situacao !== "participou").reverse().map((i) =>
        <li key={i.ano}>{i.ano} · Inscrição · {rotulos[i.situacao]}</li>)}
      {participante && <li>{jovem.ano} · {painel.edicoes.find((e) => e.ano === jovem.ano)?.numero}º EJC · <Circulo cor={jovem.circulo} /></li>}
      {painel.grupos.filter((g) => g.responsavel === jovem.id).map((g) => <li key={g.ano + g.cor}>
        {g.ano} · {g.papel === "lider" ? "Líder" : "Coordenador"} do círculo <Circulo cor={g.cor} />
      </li>)}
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

export function Jovens({ painel, atualizar }: Props) {
  const [busca, setBusca] = useState("");
  const [, filtro, anoRota, corRota] = location.hash.split("/");
  const [ano, setAno] = useState(filtro === "edicao" || filtro === "pendentes" ? anoRota ?? "" : "");
  const [cor, setCor] = useState(filtro === "edicao" ? corRota ?? "" : "");
  const [situacao, setSituacao] = useState(filtro === "pendentes" ? "pendentes" : filtro === "ativos" ? "ativo" : "");
  const [tela, setTela] = useState<Tela>();
  const [pessoa, setPessoa] = useState<Detalhe>();
  const [erro, setErro] = useState("");
  const aberta = painel.edicoes.find((e) => e.aberta);
  const [copiado, setCopiado] = useState(false);
  const previa = import.meta.env.MODE === "previa";
  const linkFicha = previa
    ? new URL("#inscricao", location.href).href
    : location.origin + "/inscricao";
  const origem = painel.edicoes.find((e) => e.ano === Number(ano) && e.ano <= painel.gestao)
    ?? painel.edicoes.find((e) => e.ano === painel.gestao)
    ?? painel.edicoes.find((e) => e.ano <= painel.gestao);
  const termo = normalizar(busca);
  const resultados = painel.jovens.filter((j) =>
    (!ano || j.ano === Number(ano)) &&
    (situacao === "pendentes" ? !ehParticipante(j.situacao) && j.situacao !== "desistente" : !situacao || j.situacao === situacao) &&
    (!cor || (j.circulo ?? "pendente") === cor) &&
    normalizar([j.nome, j.chamado, j.finalTelefone, j.comunidade].join(" ")).includes(termo));
  const titulos = { participacao: pessoa && !ehParticipante(pessoa.situacao) ? "Avaliar inscrição" : "Participação e histórico", novo: "Cadastrar jovem", editar: "Editar cadastro", perfil: "Ficha do jovem", codigo: "Identificação pessoal" };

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
      const id = filtro;
      if (id && painel.jovens.some((j) => j.id === id)) void abrir({ id });
    }
  }, []);
  return (
    <>
      {location.hash.startsWith("#jovens/edicao/") && <a className="link" href="#edicoes">← Todas as edições</a>}
      <div className="cabecalho-secao">
        <h2>Jovens <small>{resultados.length}</small></h2>
        <div className="linha">
          {aberta && <a className="link" href={previa ? "#inscricao/equipe" : linkFicha} target={previa ? "_self" : "_blank"} rel="noopener">Abrir ficha pública</a>}
          {aberta && location.protocol !== "file:" && <button type="button" className="link" onClick={async () => {
            try { await navigator.clipboard.writeText(linkFicha); setCopiado(true); }
            catch { setErro("Abra a ficha pública e copie o endereço no navegador."); }
          }}>{copiado ? "Link copiado" : "Copiar link"}</button>}
          <a className="secundario" href={"#circulos/" + (ano || painel.gestao)}>Círculos e líderes</a>
          <button className="acao" onClick={() => setTela("novo")}><Plus size={17} />{titulos.novo}</button>
        </div>
      </div>
      {origem && <p className="ajuda">O cadastro de participantes usa o {origem.numero}º EJC de {origem.ano}. Para outra turma, selecione a edição no filtro.</p>}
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
          <select aria-label="Círculo" value={cor} onChange={(e) => setCor(e.target.value)}>
            <option value="">Todos os círculos</option>
            {circulos.map((v) => <option key={v}>{v}</option>)}<option value="pendente">Sem círculo</option>
          </select>
          <select aria-label="Situação" value={situacao} onChange={(e) => setSituacao(e.target.value)}>
            <option value="">Todas as situações</option>
            <option value="pendentes">Candidatos do EJC</option>
            {Object.entries(rotulos).filter(([id]) => id !== "participou")
              .map(([id,nome]) => <option key={id} value={id}>{nome}</option>)}
          </select>
        </div>
        <Alerta texto={erro} />
        {!resultados.length ? <div className="vazio"><UserRoundPlus size={30} />
          <h3>{termo || cor || situacao || ano ? "Nenhum resultado com esses filtros" :
            "Cadastre o primeiro jovem"}</h3>
          <p>Use o cadastro para manter o histórico do EJC e gerar o código de presença.</p>
        </div> : <div className="rolagem"><table>
          <thead><tr><th>Nome</th><th>Edição</th><th>Círculo</th><th>Comunidade</th>
            <th>Situação</th><th>Pastoral</th><th>Código</th><th aria-label="Detalhes" /></tr></thead>
          <tbody>{resultados.map((j) => <tr key={j.id}>
            <td><button className="nome-jovem" onClick={() => void abrir(j)}>
              <ImagemPerfil nome={j.nome} valor={j.perfil} id={j.id} versao={j.versao}/>
              <span>{j.nome}<small>{j.chamado} · tel. final {j.finalTelefone}</small></span>
            </button></td>
            <td>{j.ano}</td><td><Circulo cor={j.circulo} /></td><td>{j.comunidade}</td>
            <td><span className={"selo " + j.situacao}>{rotulos[j.situacao]}</span></td>
            <td>{j.engajado ? "Sim" : "Não"}</td><td>{j.comCodigo ? "Emitido" : "—"}</td>
            <td><button className="icone" aria-label={"Abrir ficha de " + j.nome} onClick={() => void abrir(j)}><ChevronRight size={18} /></button></td>
          </tr>)}</tbody>
        </table></div>}
      </section>
      {tela && <Modal largo={tela !== "codigo"} titulo={titulos[tela]} fechar={() => {
        if (location.hash.endsWith("/novo")) history.replaceState(null, "", location.hash.split("/")[0]);
        setTela(undefined);
      }}>
        {(tela === "novo" || tela === "editar" || tela === "participacao") &&
          <Formulario edicoes={painel.edicoes} painel={painel}
            anoOrigem={origem?.ano}
            participacao={tela === "participacao"} atual={tela === "novo" ? undefined : pessoa} concluir={salvo} />}
        {tela === "perfil" && pessoa && <Perfil jovem={pessoa} painel={painel}
          editar={() => setTela("editar")} participacao={() => setTela("participacao")} codigo={() => setTela("codigo")} />}
        {tela === "codigo" && pessoa && <Credencial jovem={pessoa} gerado={atualizar}
          possui={!!painel.jovens.find((j) => j.id === pessoa.id)?.comCodigo} />}
      </Modal>}
    </>
  );
}
