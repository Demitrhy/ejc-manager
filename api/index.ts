import { Hono } from "hono";
import { maxCaracteresFoto } from "../shared/gestao";
import { bodyLimit } from "hono/body-limit";
import { EncontraoController } from "./Controllers/EncontraoController";
import { gestaoController } from "./Controllers/GestaoController";
import { presencaController } from "./Controllers/PresencaController";
import type { Ambiente } from "./Infrastructure/bindings";
import { sessao } from "./Infrastructure/sessao";
import { Falha } from "./Infrastructure/validacao";
import { EncontraoRepository } from "./Repositories/EncontraoRepository";
import { GestaoRepository } from "./Repositories/GestaoRepository";
import { PresencaRepository } from "./Repositories/PresencaRepository";
import { EncontraoService } from "./Services/EncontraoService";
import { GestaoService } from "./Services/GestaoService";
import { PresencaService } from "./Services/PresencaService";

const app = new Hono<Ambiente>();

app.use("/api/*", (c, next) => {
  const ficha = (c.req.method === "POST" && ["/api/inscricoes", "/api/gestao/jovens"].includes(c.req.path))
    || (c.req.method === "PUT" && /^\/api\/gestao\/jovens\/[^/]+$/.test(c.req.path));
  return bodyLimit({
    maxSize: 48 * 1024 + (ficha ? maxCaracteresFoto : 0),
    onError: (c) => c.json({ erro: "Ficha muito grande." }, 413),
  })(c, next);
});
app.use("/api/*", async (c, next) => {
  c.header("Cache-Control", "private, no-store");
  if (c.req.method !== "GET") {
    const origem = c.req.header("Origin");
    if ((origem && origem !== new URL(c.req.url).origin) ||
        c.req.header("Content-Type")?.split(";")[0] !== "application/json") {
      throw new Falha("Use a página do EJC para continuar.", 403);
    }
  }
  if (c.req.path.startsWith("/api/gestao/")) {
    if (await sessao(c, "equipe") !== "gestao") throw new Falha("Entre na área da equipe.", 401);
  } else if (["/api/sessao", "/api/inscricoes", "/api/presenca/identificar"].includes(c.req.path)
      && c.req.method === "POST") {
    const ip = c.req.header("CF-Connecting-IP") ?? "local";
    // Vários celulares usam o mesmo IP no Wi-Fi da paróquia.
    const limite = c.req.path === "/api/presenca/identificar" ? c.env.CHEGADAS : c.env.LIMITE;
    const { success } = await limite.limit({ key: c.req.path + ":" + ip });
    if (!success) throw new Falha("Aguarde um minuto antes de tentar novamente.", 429);
  }
  await next();
});

app.get("/api/encontroes", (c) => {
  const service = new EncontraoService(new EncontraoRepository(c.env.DB));
  return new EncontraoController(service).listar(c);
});

app.route("/api", gestaoController((env) => new GestaoService(new GestaoRepository(env.DB), Number(env.ANO_GESTAO))));
app.route("/api", presencaController((env) => new PresencaService(new PresencaRepository(env.DB))));

app.notFound((c) => c.json({ erro: "Rota não encontrada." }, 404));
app.onError((erro, c) => {
  if (erro instanceof Falha) return c.json({ erro: erro.message }, erro.status);
  console.error("Falha na API", c.req.method, erro.name);
  return c.json({ erro: "Não foi possível concluir a operação. Tente novamente." }, 500);
});

export default app;
