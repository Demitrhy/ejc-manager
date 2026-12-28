import { useState } from "react";
import { Plus } from "lucide-react";
import { circulos, cores, ehParticipante } from "../../shared/gestao";
import type { Painel } from "../../shared/gestao";
import { Alerta, Copiar, Modal } from "./Comum";
import { api, mensagem } from "./api";

export function Edicoes({ painel, atualizar }: { painel: Painel; atualizar: () => Promise<void> }) {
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

  return (
    <>
      <div className="cabecalho-secao"><h2>Edições e círculos</h2>
        <button className="acao" onClick={() => { setErro(""); setNovo(true); }}><Plus size={18} />Nova edição</button>
      </div>
      {aberta && <section className="painel">
        <h3>Inscrições abertas · {aberta.numero}º EJC</h3>
        <p className="ajuda">Compartilhe o formulário com os interessados em participar do encontro.</p>
        <Copiar valor={import.meta.env.MODE === "previa" ? location.href.split("#")[0] + "#inscricao" : location.origin + "/inscricao"} />
      </section>}
      {!novo && <Alerta texto={erro} />}
      <div className="edicoes">
        {edicoes.map((ed) => {
          const turma = jovens.filter((j) => j.ano === ed.ano && ehParticipante(j.situacao));
          return (
            <section className="painel" key={ed.ano}>
              <div className="linha entre"><h3>{ed.numero}º EJC · {ed.ano}</h3>
                {ed.aberta === 1 && <span className="selo">Inscrições abertas</span>}</div>
              <p className="apoio">{turma.length} encontristas · {turma.filter((j) => j.situacao === "ativo").length} ativos</p>
              {circulos.map((cor) => {
                const total = turma.filter((j) => j.circulo === cor).length;
                return <div className="distribuicao" key={cor}><span>{cor}</span>
                  <div><i style={{ width: (total / (turma.length || 1) * 100) + "%", background: cores[cor] }} /></div>
                  <strong>{total}</strong>
                </div>;
              })}
              {turma.some((j) => !j.circulo) && <p className="ajuda">Sem círculo · {turma.filter((j) => !j.circulo).length}</p>}
              {ed.ano >= gestao && <button className="secundario" disabled={ocupado || (!!aberta && !ed.aberta)}
                onClick={() => void gravar({ ano: ed.ano, aberta: !ed.aberta })}>
                {ed.aberta ? "Encerrar inscrições" : "Abrir inscrições"}
              </button>}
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
          <p className="ajuda">O mesmo ano pode ter círculos de cinco cores. Cada edição mantém sua lista de jovens.</p>
          <Alerta texto={erro} />
          <div className="botoes"><button className="acao" disabled={ocupado}>Criar edição</button></div>
        </form>
      </Modal>}
    </>
  );
}
