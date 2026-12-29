import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Navegacao } from "../gestao/Navegacao";
import { App } from "../App";
import Gestao from "../gestao/Gestao";
import { Inscricao } from "../gestao/Publico";
import { ResumoGeral, Recentes } from "../gestao/Acompanhamento";
import { Celular } from "./Celular";
import { calendario, leitorExemplo, painelExemplo, reiniciar } from "./dados";
import "../styles.css";
import "../gestao/gestao.css";
import "../gestao/acompanhamento.css";
import "./previa.css";

function destino() {
  const nome = location.hash.slice(1).split("/")[0] || "site";
  if (["site","calendario","ficha-tour","inscricao","qr","celular"].includes(nome)) return nome;
  return "gestao";
}

function Previa() {
  const [tela,mudar] = useState(destino);
  const [versao,definir] = useState(0);
  useEffect(() => {
    function navegar() {
      const pagina = destino();
      mudar(pagina);
      requestAnimationFrame(() => {
        if (pagina === "calendario") document.getElementById("calendario")?.scrollIntoView();
        else window.scrollTo(0,0);
      });
    }
    function abrir(e: MouseEvent) {
      const link = e.target instanceof Element ? e.target.closest("a") : null;
      const href = link?.getAttribute("href");
      if (e.defaultPrevented || !href?.startsWith("/")) return;
      e.preventDefault();
      location.hash = href === "/gestao" ? "inicio" : href === "/inscricao" ? "inscricao" : "site";
    }
    window.addEventListener("hashchange",navegar);
    document.addEventListener("click",abrir);
    if (location.hash === "#calendario") navegar();
    return () => {
      window.removeEventListener("hashchange",navegar);
      document.removeEventListener("click",abrir);
    };
  }, []);

  if (tela === "inscricao" || document.body.hasAttribute("data-cadastro")) return <Inscricao />;
  const painel = painelExemplo();
  const qr = () => { location.hash = "qr"; };
  const inicial = tela === "site" || tela === "calendario";
  const telefone = tela === "qr" || tela === "celular";
  return <div className="previa-ejc" key={versao}>
    <Navegacao ambiente="previa" reiniciar={() => {
      reiniciar(); location.hash = "site"; mudar("site"); definir(versao + 1); window.scrollTo(0,0);
    }}>
      {inicial && <App previa={{
        calendario, cartaz: qr,
        acompanhamento: <ResumoGeral painel={painel} ano={2027} mostrarQR={qr} />,
        cadastros: <Recentes painel={painel} />,
      }} />}
      {telefone && <Celular />}
      {tela === "ficha-tour" && <Inscricao />}
      {tela === "gestao" && <Gestao />}
    </Navegacao>
  </div>;
}

if (location.hash.startsWith("#celular")) leitorExemplo();
createRoot(document.getElementById("raiz")!).render(<Previa />);
