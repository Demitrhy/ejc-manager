import { useState } from "react";
import type { FormEvent } from "react";
import { ArrowLeft, ArrowRight, Check, Save } from "lucide-react";
import { circulos, ehParticipante, nomePapel, rotulos } from "../../shared/gestao";
import type { Cadastro, Detalhe, Edicao, Painel } from "../../shared/gestao";
import { api, mensagem } from "./api";
import { Alerta, Circulo } from "./Comum";
import { EscolhaPerfil } from "./FotoPerfil";
import { Endereco } from "./Endereco";
import { Historico } from "./Historico";

type Props = {
  edicoes: Edicao[];
  painel?: Painel;
  atual?: Detalhe;
  inscricao?: boolean;
  limiteOrigem?: number;
  anoOrigem?: number;
  participacao?: boolean;
  concluir: (id?: string) => void;
};
const passos = ["Dados pessoais", "Endereço", "Igreja"];
const inscricoes = ["inscrito","avaliacao","selecionado","desistente"] as const;
const vinculos = ["ativo","afastado","inativo"] as const;

function nova(ano: number, inscricao: boolean): Cadastro {
  return {
    nome: "", chamado: "", sexo: "N", nascimento: "", telefone: "",
    endereco: { cep: "", rua: "", numero: "", complemento: "", bairro: "", cidade: "", uf: "" },
    comunidade: "", pastorais: [], situacao: inscricao ? "inscrito" : "ativo",
    ano, circulo: null, atuacoes: [], negativas: [],
  };
}

export function Formulario({ painel, edicoes, atual, inscricao, limiteOrigem, anoOrigem, participacao = false, concluir }: Props) {
  const aberta = painel?.edicoes.find((e) => e.aberta);
  const anoMaximo = Math.min(limiteOrigem ?? Infinity, painel?.gestao ?? Infinity);
  const [passo, mudarPasso] = useState(0);
  const [ficha, alterar] = useState<Cadastro>(() => {
    if (atual) return atual;
    const origem = anoOrigem ?? edicoes.find((e) => e.ano === anoMaximo)?.ano ??
      edicoes.find((e) => e.ano <= anoMaximo)?.ano ?? edicoes[0]!.ano;
    return nova(origem, !!inscricao);
  });
  function exemplo() {
    if (import.meta.env.MODE !== "previa") return;
    void import("../previa/dados").then((modulo) => {
      const { id, versao, inscricoes, ...dados } = modulo.modeloInscricao();
      alterar({ ...dados, perfil: ficha.perfil, ano: ficha.ano, situacao: ficha.situacao, circulo: ficha.circulo,
        endereco: { ...dados.endereco, cep:"01001000", rua:"Praça da Sé", bairro:"Sé", cidade:"São Paulo", uf:"SP", numero:"", complemento:"" },
      });
      setParticipa(true);
      setPastorais(dados.pastorais.join(", "));
      setAviso("");
    });
  }
  const [participa, setParticipa] = useState(ficha.pastorais.length > 0);
  const [pastorais, setPastorais] = useState(ficha.pastorais.join(", "));
  const [aviso, setAviso] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [preparandoFoto, setPreparandoFoto] = useState(false);


  const confirmado = ehParticipante(ficha.situacao);
  const anterior = atual && ehParticipante(atual.situacao);
  const anos = (painel?.gestao ?? ficha.ano) - ficha.ano;
  const anosServico = edicoes.filter((e) => e.ano > ficha.ano && e.ano <= (painel?.gestao ?? 0));
  const liderancas = painel
    ? painel.grupos.filter((g) => g.ano === ficha.ano).map((g) => ({
        cor: g.cor, papel: g.papel, nome: painel.jovens.find((j) => j.id === g.responsavel)?.nome ?? "",
      }))
    : edicoes.find((e) => e.ano === ficha.ano)?.liderancas ?? [];
  const opcoes = circulos.map((cor) => ({ cor, equipe: liderancas.filter((l) => l.cor === cor) }))
    .filter(({ cor, equipe }) => equipe.length || cor === ficha.circulo);
  const ultimo = passos.length - 1;
  const opcoesAno = anterior || (atual && atual.situacao !== "desistente")
    ? edicoes.filter((e) => e.ano === atual.ano)
    : edicoes.filter((e) => !confirmado || e.ano <= anoMaximo);

  function campo<K extends keyof Cadastro>(nome: K, valor: Cadastro[K]) {
    alterar((anterior) => ({ ...anterior, [nome]: valor }));
  }

  function etapa(i: number) {
    setAviso("");
    mudarPasso(i);
  }

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (salvando || preparandoFoto) return;
    if (!participacao && passo === 0 && !ficha.nome.trim().includes(" ")) return setAviso("Informe o nome e o sobrenome.");
    const lista = participa ? [...new Set(pastorais.split(/[,;]+/).map((p) => p.trim()).filter(Boolean))] : [];
    if (passo === 1) {
      const { rua, bairro, cidade, uf, numero } = ficha.endereco;
      if (![rua, bairro, cidade, uf].every((parte) => parte.trim())) return setAviso("Aguarde a busca do CEP ou complete o endereço.");
      if (!numero.trim()) return setAviso("Informe o número da casa.");
    }
    if (passo === 2 && participa && !lista.length) return setAviso("Informe pelo menos uma pastoral.");
    if (!participacao && passo === 0 && ficha.nascimento >= new Date().toISOString().slice(0,10)) return setAviso("Informe uma data de nascimento anterior a hoje.");
    if (!participacao && passo === 0 && ficha.telefone.length < 10) return setAviso("Confira o telefone com DDD.");
    if (!participacao && passo !== ultimo) return etapa(passo + 1);
    const dados = { ...ficha, pastorais: participacao ? ficha.pastorais : lista, negativas: confirmado && anos > 0 ? ficha.negativas : [] };
    setSalvando(true);
    setAviso("");
    try {
      if (painel) {
        const rota = "gestao/jovens" + (atual ? "/" + atual.id : "");
        const resposta = await api<{ id: string }>(rota, dados, atual ? "PUT" : "POST");
        concluir(resposta.id);
      } else {
        const { nome, chamado, sexo, nascimento, telefone, endereco, comunidade, pastorais, ano, circulo, perfil } = dados;
        await api("inscricoes", { nome, chamado, sexo, nascimento, telefone, endereco, comunidade, pastorais, ano, circulo, perfil });
        concluir();
      }
    } catch (erro) {
      setAviso(mensagem(erro));
    } finally {
      setSalvando(false);
    }
  }

  const edicao = (
    <label>{confirmado ? "Edição em que fez o EJC" : "Inscrição para o EJC"}
      <select required value={ficha.ano} disabled={opcoesAno.length === 1 || ficha.atuacoes.length > 0 || ficha.negativas.length > 0}
        onChange={(e) => alterar({ ...ficha, ano: Number(e.target.value), circulo: null })}>
        {opcoesAno.map((ed) => <option key={ed.ano} value={ed.ano}>{ed.numero}º EJC · {ed.ano}</option>)}
      </select>
    </label>
  );

  const escolhaCirculo = (
    <fieldset className="inteiro escolha-circulo">
      <legend>Quem são os líderes do seu círculo?</legend>
      {opcoes.length > 0 ? <div className="opcoes-circulo">
        {opcoes.map(({ cor, equipe }) => (
          <label className="opcao" key={cor}>
            <input type="radio" name="circulo" value={cor} checked={ficha.circulo === cor}
              disabled={!equipe.length} onChange={() => campo("circulo", cor)} />
            <span><Circulo cor={cor} />
              <small>{equipe.map((p) => p.papel === "lider" ? p.nome : p.nome + " (" + nomePapel[p.papel] + ")").join(" · ") || "Aguardando liderança"}</small>
            </span>
          </label>
        ))}
        <label className="opcao">
          <input type="radio" name="circulo" value="" checked={!ficha.circulo} onChange={() => campo("circulo", null)} />
          Ainda não sei
        </label>
      </div> : <p className="ajuda">A equipe ainda vai definir os líderes de {ficha.ano}. Você pode concluir o cadastro e informar o círculo à equipe depois.</p>}
      {painel && !liderancas.length && <a className="link" href={"#circulos/" + ficha.ano}>Criar círculo com líder ou coordenador <ArrowRight size={15}/></a>}
    </fieldset>
  );

  return (
    <form className="ficha" onSubmit={enviar}>
      {!participacao && <ol className="etapas">
        {passos.map((titulo, i) => (
          <li key={titulo} aria-current={passo === i ? "step" : undefined}>
            <button type="button" disabled={i > passo || salvando || preparandoFoto} onClick={() => etapa(i)}>
              <span>{i < passo ? <Check size={14} /> : i + 1}</span>{titulo}
            </button>
          </li>
        ))}
      </ol>}
      {!participacao && <h3>{passos[passo]}</h3>}
      {import.meta.env.MODE === "previa" && !atual && passo === 0 &&
        <button className="secundario exemplo-ficha" type="button" disabled={preparandoFoto} onClick={exemplo}>Preencher com exemplo</button>}
      {!participacao && passo === 0 && (
        <div className="campos" key="pessoais">
          {!atual && painel && !limiteOrigem && aberta &&
            <label className="inteiro">Tipo de cadastro
              <select value={ficha.situacao} onChange={(e) => {
                const candidato = e.target.value === "inscrito";
                const ano = candidato ? aberta.ano : anoOrigem ?? painel.gestao;
                alterar({ ...ficha, ano, situacao: candidato ? "inscrito" : "ativo", circulo: null });
              }}>
                <option value="ativo">Jovem que já participou · {anoOrigem ?? painel.gestao}</option>
                <option value="inscrito">Candidato ao {aberta.numero}º EJC · {aberta.ano}</option>
              </select>
            </label>}
          {!atual && (!painel || limiteOrigem) && edicao}
          <EscolhaPerfil valor={ficha.perfil} nome={ficha.nome} mudar={(perfil) => campo("perfil", perfil)}
            processando={preparandoFoto} processar={setPreparandoFoto} />
          <label className="inteiro">Nome completo
            <input autoComplete="name" required autoFocus value={ficha.nome} maxLength={120}
              onChange={(e) => campo("nome", e.target.value)} />
          </label>
          <label>Como deseja ser chamado?
            <input value={ficha.chamado} autoComplete="nickname" required maxLength={60}
              onChange={(e) => campo("chamado", e.target.value)} />
          </label>
          <label>Sexo
            <select value={ficha.sexo} onChange={(e) => campo("sexo", e.target.value as Cadastro["sexo"])}>
              <option value="N">Prefiro não informar</option><option value="F">Feminino</option><option value="M">Masculino</option>
            </select>
          </label>
          <label>Data de nascimento
            <input type="date" autoComplete="bday" min="1900-01-01" max={new Date().toISOString().slice(0,10)}
              required value={ficha.nascimento} onChange={(e) => campo("nascimento", e.target.value)} />
          </label>
          <label>Telefone com DDD
            <input type="tel" autoComplete="tel-national" required placeholder="(00) 00000-0000" maxLength={15}
              value={ficha.telefone.replace(/^(\d{2})(\d+)/, "($1) $2").replace(/(\d{4,5})(\d{4})$/, "$1-$2")}
              pattern=".{14,15}" onChange={(e) => campo("telefone", e.target.value.replace(/\D/g,"").slice(0,11))} />
          </label>
        </div>
      )}
      {passo === 1 && <Endereco valor={ficha.endereco} mudar={(endereco) => campo("endereco", endereco)} />}
      {passo === 2 && (
        <div className="campos" key="igreja">
          <label className="inteiro">De qual comunidade você faz parte?
            <input list="comunidades" required maxLength={120} value={ficha.comunidade}
              placeholder="Nome da comunidade" onChange={(e) => campo("comunidade",e.target.value)} />
            <datalist id="comunidades"><option value="Matriz" /><option value="Sem vínculo atual" /></datalist>
          </label>
          <label className="opcao inteiro">
            <input type="checkbox" checked={ficha.comunidade === "Sem vínculo atual"}
              onChange={(e) => campo("comunidade", e.target.checked ? "Sem vínculo atual" : "")} /> Sem vínculo com uma comunidade
          </label>
          <fieldset className="inteiro"><legend>Participa de alguma pastoral?</legend>
            <div className="linha">
              {[true, false].map((sim) => <label key={String(sim)} className="opcao">
                <input type="radio" name="pastoral" checked={participa === sim} onChange={() => setParticipa(sim)} />
                {sim ? "Sim" : "Não"}
              </label>)}
            </div>
          </fieldset>
          {participa && <label className="inteiro">Quais pastorais?
            <input value={pastorais} required placeholder="Separe os nomes por vírgula"
              onChange={(e) => setPastorais(e.target.value)} />
          </label>}
          {!limiteOrigem && escolhaCirculo}
          {!painel && <p className="ajuda inteiro">A equipe de Fichas usará os dados para avaliar a inscrição e entrar em contato. Se precisar corrigir sua ficha, procure a equipe da paróquia.</p>}
        </div>
      )}
      {participacao && atual && painel && (
        <>
          <div className="campos">
            <label>Situação
              <select value={ficha.situacao} onChange={(e) => {
                const situacao = e.target.value as Cadastro["situacao"];
                campo("situacao", situacao);
              }}>
                {!anterior && inscricoes.map((v) => <option key={v} value={v}>{rotulos[v]}</option>)}
                {vinculos.map((v) => <option key={v} value={v}>{rotulos[v]}</option>)}
              </select>
            </label>
            {edicao}
            {escolhaCirculo}
            {confirmado && <p className="ajuda">Tempo de caminhada na gestão de {painel.gestao} <strong>· {anos} {anos === 1 ? "ano" : "anos"}</strong></p>}
          </div>
          {confirmado && anos > 0 && <Historico atuacoes={ficha.atuacoes} opcoes={anosServico}
            negativas={ficha.negativas} mudar={(atuacoes, negativas) => alterar({ ...ficha, atuacoes, negativas })} />}
          {confirmado && !anterior && <label className="opcao confirmar">
            <input type="checkbox" required /> Confirmo que este jovem participou do EJC da edição selecionada.
          </label>}
        </>
      )}
      <Alerta texto={aviso} />
      <div className="botoes">
        {!participacao && passo > 0 && <button type="button" className="secundario" disabled={salvando} onClick={() => etapa(passo - 1)}>
          <ArrowLeft size={16} />Voltar
        </button>}
        <button type="submit" className="acao" disabled={salvando || preparandoFoto}>
          {participacao || passo === ultimo ? <><Save size={17} />{salvando ? "Salvando…" : painel ? "Salvar cadastro" : "Enviar inscrição"}</>
            : <>Continuar <ArrowRight size={17} /></>}
        </button>
      </div>
    </form>
  );
}
