import { useState } from "react";
import { ArrowLeft, Pencil, Plus, Trash2, UserRoundPlus } from "lucide-react";
import { circulos, ehParticipante, nomePapel } from "../../shared/gestao";
import type { Cor, Edicao, Grupo, Painel } from "../../shared/gestao";
import { api, mensagem } from "./api";
import { Alerta, Circulo, Modal } from "./Comum";
import { Formulario } from "./Cadastro";

type Props = { painel: Painel; edicao: Edicao; atualizar: () => Promise<void> };

export function Turma({ painel, edicao, atualizar }: Props) {
  const { ano, numero } = edicao;
  const [cor, selecionar] = useState<Cor>();
  const [cadastro, cadastrar] = useState(false);
  const [lider, escolher] = useState("");
  const [papel, cargo] = useState<Grupo["papel"]>("lider");
  const [edicaoFuncao, editar] = useState<Grupo>();
  const [remocao, remover] = useState<Grupo>();
  const [ocupado, aguardar] = useState(false);
  const [erro, avisar] = useState("");
  const [aviso, informar] = useState("");
  const grupos = painel.grupos.filter((g) => g.ano === ano);
  const pessoas = new Map(painel.jovens.map((j) => [j.id, j.nome]));
  const coresAtivas = new Set(grupos.map((g) => g.cor));
  const totalPessoas = new Set(grupos.map((g) => g.responsavel)).size;
  const disponivel = circulos.find((c) => !coresAtivas.has(c));
  const permiteCadastro = painel.edicoes.some((e) => e.ano <= Math.min(ano, painel.gestao));
  const candidatos = !cor || edicaoFuncao ? [] : painel.jovens.filter((j) => ehParticipante(j.situacao) && j.ano <= ano &&
    (ano < painel.gestao || j.situacao === "ativo") &&
    !grupos.some((g) => g.cor === cor && g.responsavel === j.id))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  const elegivel = !!edicaoFuncao || candidatos.some((j) => j.id === lider);

  function abrir(c: Cor, novo = false) {
    editar(undefined);
    selecionar(c);
    cadastrar(novo);
    escolher("");
    cargo("lider");
    avisar("");
    informar("");
  }

  async function salvar(grupo: Grupo, metodo: "PUT" | "DELETE") {
    if (ocupado) return;
    aguardar(true);
    avisar("");
    try {
      await api("gestao/circulos", grupo, metodo);
      await atualizar();
      const resultado = metodo === "DELETE" ? "Liderança removida" : edicaoFuncao ? "Função atualizada" : "Liderança adicionada";
      informar(resultado + " · Círculo " + grupo.cor + ".");
      editar(undefined);
      selecionar(undefined);
      remover(undefined);
    } catch (e) { avisar(mensagem(e)); }
    finally { aguardar(false); }
  }

  return <>
    <a href="#edicoes" className="link"><ArrowLeft size={16}/> Todas as edições</a>
    <section className="painel turma-ejc">
      <div className="linha entre">
        <div><h2>{numero}º EJC · {ano}</h2>
          <p className="apoio">{coresAtivas.size} {coresAtivas.size === 1 ? "círculo" : "círculos"} com liderança · {totalPessoas} {totalPessoas === 1 ? "responsável" : "responsáveis"}</p>
        </div>
        <div className="linha acoes-lideranca">
          {permiteCadastro && <button className="secundario" onClick={() => abrir(disponivel ?? circulos[0], true)}>
            <UserRoundPlus size={17}/> Cadastrar líder
          </button>}
          {disponivel && <button className="acao" onClick={() => abrir(disponivel)}>
            <Plus size={17}/> Criar círculo
          </button>}
        </div>
      </div>
      {aviso && !cor && !remocao && <p className="sucesso" role="status">{aviso}</p>}
      <div className="grupos-ejc">
        {circulos.map((c) => {
          const equipe = grupos.filter((g) => g.cor === c);
          const acao = equipe.length ? "Adicionar líder" : "Criar círculo";
          return <article key={c} className={equipe.length ? "" : "circulo-disponivel"}>
            <div className="linha entre"><Circulo cor={c} /><span className="total-lideres" aria-label={equipe.length + " na liderança"}>{equipe.length}</span></div>
            {equipe.length === 0 && <p className="ajuda">Sem liderança</p>}
            {equipe.map((g) => {
              const nome = pessoas.get(g.responsavel);
              return <div key={g.responsavel} className="lider-circulo">
                <div><button className="funcao-lider" title="Editar função" aria-label={"Editar função de " + nome + " no círculo " + c}
                  onClick={() => { abrir(c); editar(g); escolher(g.responsavel); cargo(g.papel); }}>
                  {nomePapel[g.papel]} <Pencil size={12}/>
                </button>
                  <a href={"#jovens/" + g.responsavel}>{nome}</a>
                </div>
                <button className="icone" title="Remover líder" aria-label={"Remover " + nome + " do círculo " + c}
                  onClick={() => { avisar(""); informar(""); remover(g); }}>
                  <Trash2 size={16}/>
                </button>
              </div>;
            })}
            <button className="link" onClick={() => abrir(c)} aria-label={acao + " · " + c}>
              <Plus size={15}/> {acao}
            </button>
          </article>;
        })}
      </div>
    </section>
    {cor && <Modal largo={cadastro} titulo={cadastro ? "Cadastrar líder" : edicaoFuncao ? "Editar função" : coresAtivas.has(cor) ? "Adicionar líder" : "Criar círculo"}
      fechar={() => { if (!ocupado) selecionar(undefined); }}>
      {cadastro ? <>
        <p className="apoio">Após salvar a ficha, escolha a cor e confirme a função nesta edição.</p>
        <Formulario edicoes={painel.edicoes} painel={painel} limiteOrigem={ano} concluir={(id) => {
          escolher(id ?? ""); cadastrar(false); void atualizar();
          informar("Ficha salva. Confirme o círculo e a função.");
        }} />
      </> : <form className="ficha" onSubmit={(e) => {
        e.preventDefault();
        if (elegivel) void salvar({ ano, cor, responsavel: lider, papel }, "PUT");
      }}>
        <p className="legenda">{numero}º EJC · {ano}</p>
        {aviso && <p className="sucesso" role="status">{aviso}</p>}
        <div className="campos">
          <label>Cor do círculo<select disabled={!!edicaoFuncao} value={cor} onChange={(e) => selecionar(e.target.value as Cor)}>
            {circulos.map((c) => <option key={c}>{c}</option>)}
          </select></label>
          <label>Função<select value={papel} onChange={(e) => cargo(e.target.value as Grupo["papel"])}>
            <option value="lider">Líder</option><option value="coordenador">Coordenador</option>
          </select></label>
          {edicaoFuncao ? <p className="inteiro"><strong>{pessoas.get(lider)}</strong></p> :
          <label className="inteiro">Responsável
            <select required value={elegivel ? lider : ""} onChange={(e) => escolher(e.target.value)}>
              <option value="">{candidatos.length ? "Selecione uma pessoa cadastrada" : "Nenhuma pessoa disponível"}</option>
              {candidatos.map((j) => <option key={j.id} value={j.id}>{j.nome} · {j.ano} · final {j.finalTelefone}</option>)}
            </select>
          </label>}
          {!edicaoFuncao && permiteCadastro && <button className="link inteiro" type="button" onClick={() => cadastrar(true)}>
            <UserRoundPlus size={16}/> Cadastrar novo líder
          </button>}
        </div>
        <Alerta texto={erro} />
        <div className="botoes">
          <button type="button" className="secundario" disabled={ocupado} onClick={() => selecionar(undefined)}>Cancelar</button>
          <button className="acao" disabled={ocupado || !elegivel || edicaoFuncao?.papel === papel}>{ocupado ? "Salvando…" : edicaoFuncao ? "Salvar função" : coresAtivas.has(cor) ? "Adicionar líder" : "Criar círculo"}</button>
        </div>
      </form>}
    </Modal>}
    {remocao && <Modal titulo="Remover liderança?" fechar={() => { if (!ocupado) remover(undefined); }}>
      <p>Remover <strong>{pessoas.get(remocao.responsavel)}</strong> da liderança do círculo <strong>{remocao.cor}</strong> em {ano}?</p>
      <p className="apoio">A ficha da pessoa e os jovens do círculo serão mantidos.</p>
      {grupos.filter((g) => g.cor === remocao.cor).length === 1 &&
        <p className="nota-form">O círculo ficará sem liderança e voltará a aparecer em novos cadastros quando tiver um responsável.</p>}
      <Alerta texto={erro} />
      <div className="botoes">
        <button className="secundario" disabled={ocupado} onClick={() => remover(undefined)}>Cancelar</button>
        <button className="acao" disabled={ocupado} onClick={() => void salvar(remocao, "DELETE")}>
          <Trash2 size={16}/> {ocupado ? "Removendo…" : "Remover líder"}
        </button>
      </div>
    </Modal>}
  </>;
}
