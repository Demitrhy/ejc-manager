import { Plus, Trash2 } from "lucide-react";
import { funcoes } from "../../shared/gestao";
import type { Atuacao, Cadastro, Edicao } from "../../shared/gestao";

type Negativas = Cadastro["negativas"];
type Props = {
  atuacoes: Atuacao[];
  opcoes: Edicao[];
  negativas: Negativas;
  mudar: (itens: Atuacao[], negativas: Negativas) => void;
};
const perguntas = [
  { funcao: "coordenacao", titulo: "Já coordenou alguma equipe?" },
  { funcao: "geral", titulo: "Já foi Coordenador Geral do Encontro?" },
] as const;

export function Historico({ atuacoes, opcoes, negativas, mudar }: Props) {
  function gravar(itens: Atuacao[]) {
    mudar(itens, negativas.filter((funcao) => !itens.some((a) => a.funcao === funcao)));
  }

  function alterar(indice: number, valor: Partial<Atuacao>) {
    gravar(atuacoes.map((registro, i) => i === indice ? { ...registro, ...valor } : registro));
  }

  function resposta(funcao: Negativas[number], sim: boolean) {
    const anteriores = atuacoes.filter((a) => a.funcao === funcao);
    if (sim) {
      if (!anteriores.length) gravar([...atuacoes, { ano: opcoes[0]!.ano, funcao, equipe: "" }]);
      return;
    }
    if (anteriores.length && !confirm("Remover as atuações desta função da ficha? A alteração só será gravada ao salvar.")) return;
    mudar(atuacoes.filter((a) => a.funcao !== funcao), [...negativas.filter((id) => id !== funcao), funcao]);
  }

  return (
    <section className="historico">
      <h3>Serviço e liderança</h3>
      {perguntas.map(({ funcao, titulo }) => (
        <fieldset className="pergunta" key={funcao}>
          <legend>{titulo}</legend>
          <div className="linha">
            {[true, false].map((sim) => <label className="opcao" key={String(sim)}>
              <input type="radio" name={funcao}
                checked={sim ? atuacoes.some((a) => a.funcao === funcao) : negativas.includes(funcao)}
                onChange={() => resposta(funcao, sim)} /> {sim ? "Sim" : "Não"}
            </label>)}
            {negativas.includes(funcao) && <button type="button" className="link"
              onClick={() => mudar(atuacoes, negativas.filter((id) => id !== funcao))}>Limpar resposta</button>}
          </div>
        </fieldset>
      ))}
      <p className="ajuda">Registre uma linha por função e edição. Para coordenação de equipe, informe o nome da equipe.</p>
      {atuacoes.map((registro, i) => (
        <div key={i} className="atuacao">
          <label>Edição
            <select value={registro.ano} onChange={(e) => alterar(i, { ano: Number(e.target.value) })}>
              {opcoes.map((ed) => <option key={ed.ano} value={ed.ano}>{ed.ano}</option>)}
            </select>
          </label>
          <label>Função
            <select value={registro.funcao} onChange={(e) => alterar(i, {
              funcao: e.target.value as Atuacao["funcao"], equipe: e.target.value === "geral" ? "" : registro.equipe,
            })}>
              {Object.entries(funcoes).map(([id, titulo]) => <option key={id} value={id}>{titulo}</option>)}
            </select>
          </label>
          {registro.funcao !== "geral" && <label>{registro.funcao === "dirigente" ? "Pasta" : "Equipe"}
            <input required maxLength={120} value={registro.equipe} onChange={(e) => alterar(i, { equipe: e.target.value })} />
          </label>}
          <button type="button" className="icone" aria-label="Remover atuação" onClick={() => gravar(atuacoes.filter((_,n) => n !== i))}>
            <Trash2 size={17} />
          </button>
        </div>
      ))}
      <button type="button" className="secundario" onClick={() => gravar([...atuacoes, {
        ano: opcoes[0]!.ano, funcao: "servico", equipe: "",
      }])}><Plus size={16} /> Adicionar atuação</button>
    </section>
  );
}
