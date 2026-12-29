import { createRoot } from "react-dom/client";
import { lazy, Suspense } from "react";
import { App } from "./App";
import "./styles.css";
import "./gestao/gestao.css";
import "./gestao/acompanhamento.css";

const Gestao = lazy(() => import("./gestao/Gestao"));
const Inscricao = lazy(() => import("./gestao/Publico").then((m) => ({ default: m.Inscricao })));
const Presenca = lazy(() => import("./gestao/Publico").then((m) => ({ default: m.Presenca })));
const rotas: Record<string, React.ComponentType> = {
  "/gestao": Gestao, "/cadastro": Inscricao, "/inscricao": Inscricao, "/presenca": Presenca,
};
const endereco = location.pathname.replace(/\/$/, "");
const Tela = rotas[endereco] ?? App;
const titulos: Record<string,string> = {
  "/gestao": "Gestão de jovens", "/cadastro": "Cadastro do jovem", "/inscricao": "Inscrição para o Encontro", "/presenca": "Presença no Encontrão",
};
if (titulos[endereco]) document.title = titulos[endereco] + " · EJC 2027";
createRoot(document.getElementById("root")!).render(
  <Suspense fallback={<p className="aviso" role="status">Carregando…</p>}><Tela /></Suspense>,
);
