import { useState } from "react";
import { Plus } from "lucide-react";
import { circulos, cores, ehParticipante } from "../../shared/gestao";
import type { Painel } from "../../shared/gestao";
import { Alerta, Modal } from "./Comum";
import { Turma } from "./Turma";
import { api, mensagem } from "./api";

export function Edicoes({ ano, painel, atualizar }: { ano: number; painel: Painel; atualizar: () => Promise<void> }) {
  const [novo,setNovo] = useState(false);
  const [erro,setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const { edicoes, jovens, gestao } = painel;
  const aberta = edicoes.find((e) => e.aberta);

  async function gravar(dados: { ano: number; numero: number } | { ano: number; aberta: boolean }) {
    setOcupado(true);
    setErro("");
    try {
      if ("numero" in dados) await api("gestao/edicoes", dados);
      else await api("gestao/inscricoes", dados, "PUT");
      setNovo(false);
      await atualizar();
    } catch (e) { setErro(mensagem(e)); }
    finally { setOcupado(false); }
  }

  const escolhida = edicoes.find((e) => e.ano === ano);
  if (escolhida) return <Turma painel={painel} edicao={escolhida} atualizar={atualizar} />;

  return (
    <>
      <div className="cabecalho-secao"><p className="apoio">Selecione uma edição para consultar os jovens e organizar os círculos.</p>
        <button className="acao" onClick={() => { setErro(""); setNovo(true); }}><Plus size={18} />Nova edição</button>
      </div>

      {!novo && <Alerta texto={erro} />}
      <div className="edicoes">
        {edicoes.map((ed) => {
          const grupos = painel.grupos.filter((g) => g.ano === ed.ano);
          const turma = jovens.filter((j) => j.ano === ed.ano && ehParticipante(j.situacao));
          return (
            <section className="painel" key={ed.ano}>
              <div className="linha entre"><h3>{ed.numero}º EJC · {ed.ano}</h3>
                {ed.aberta === 1 && <span className="selo">Inscrições abertas</span>}</div>
              <p className="apoio">{turma.length} encontristas · {turma.filter((j) => j.situacao === "ativo").length} ativos</p>
              {circulos.filter((cor) => grupos.some((g) => g.cor === cor) || turma.some((j) => j.circulo === cor)).map((cor) => {
                const total = turma.filter((j) => j.circulo === cor).length;
                return <a className="distribuicao" key={cor} href={"#jovens/edicao/" + ed.ano + "/" + cor} aria-label={"Ver círculo " + cor + " de " + ed.ano}><span>{cor}</span>
                  <div><i style={{ width: (total / (turma.length || 1) * 100) + "%", background: cores[cor] }} /></div>
                  <strong>{total}</strong>
                </a>;
              })}
              {turma.some((j) => !j.circulo) && <p className="ajuda">Sem círculo · {turma.filter((j) => !j.circulo).length}</p>}
              {!grupos.length && !turma.length && <p className="ajuda">Crie o primeiro círculo e escolha a liderança desta edição.</p>}
              <div className="linha acoes-turma">
                <a className="secundario" href={"#circulos/" + ed.ano}>Círculos e líderes</a>
                <a className="link" href={"#jovens/edicao/" + ed.ano}>Ver jovens</a>
                {ed.ano >= gestao && <button className="secundario" disabled={ocupado || (!!aberta && !ed.aberta)}
                  onClick={() => void gravar({ ano: ed.ano, aberta: !ed.aberta })}>
                  {ed.aberta ? "Encerrar inscrições" : "Abrir inscrições"}
                </button>}
              </div>
            </section>
          );
        })}
      </div>
      {novo && <Modal titulo="Nova edição" fechar={() => setNovo(false)}>
        <form className="ficha" onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          void gravar({ ano: Number(f.get("ano")), numero: Number(f.get("numero")) });
        }}>
          <div className="campos">
            <label>Número do EJC<input type="number" name="numero" min="1" max="999" required /></label>
            <label>Ano<input type="number" name="ano" min="1950" max="2100" required /></label>
          </div>
          <p className="ajuda">Depois de salvar, abra Círculos e líderes para definir os responsáveis de cada cor.</p>
          <Alerta texto={erro} />
          <div className="botoes"><button className="acao" disabled={ocupado}>Criar edição</button></div>
        </form>
      </Modal>}
    </>
  );
}
