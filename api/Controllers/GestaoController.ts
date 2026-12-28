import { Hono } from "hono";
import { z } from "zod";
import { cadastroSchema, edicaoSchema, inscricaoSchema } from "../../shared/gestao";
import type { Ambiente } from "../Infrastructure/bindings";
import { Falha, ler } from "../Infrastructure/validacao";
import { entrar, sair } from "../Infrastructure/sessao";
import type { IGestaoService } from "../Services/GestaoService";

export function gestaoController(criar: (ambiente: Ambiente["Bindings"]) => IGestaoService) {
  const rotas = new Hono<Ambiente>();

  rotas.post("/sessao", async (c) => {
    const { chave } = await ler(c, z.object({ chave: z.string().max(500) }));
    await entrar(c, chave);
    return c.json({ acesso: true });
  });
  rotas.delete("/sessao", (c) => {
    sair(c, "equipe");
    return c.json({ acesso: false });
  });
  rotas.get("/inscricoes", async (c) => c.json(await criar(c.env).abertas()));
  rotas.post("/inscricoes", async (c) => {
    const ficha = await ler(c, inscricaoSchema);
    await criar(c.env).salvar({ ...ficha, situacao: "inscrito", circulo: null, atuacoes: [], negativas: [] }, undefined, true);
    return c.json({ recebido: true }, 202);
  });


  rotas.get("/gestao/painel", async (c) => {
    const ano = c.req.query("ano") ?? c.env.ANO_GESTAO;
    if (!/^[2-9]\d{3}$/.test(ano)) throw new Falha("Ano inválido.");
    return c.json(await criar(c.env).painel(Number(ano)));
  });
  rotas.get("/gestao/jovens/:id", async (c) => c.json(await criar(c.env).detalhe(c.req.param("id"))));
  rotas.post("/gestao/jovens", async (c) => {
    const id = await criar(c.env).salvar(await ler(c, cadastroSchema));
    return c.json({ id }, 201);
  });
  rotas.put("/gestao/jovens/:id", async (c) => {
    const id = await criar(c.env).salvar(await ler(c, cadastroSchema), c.req.param("id"));
    return c.json({ id });
  });
  rotas.post("/gestao/jovens/:id/codigo", async (c) => {
    const codigo = await criar(c.env).emitirCodigo(c.req.param("id"));
    return c.json({ codigo });
  });
  rotas.post("/gestao/edicoes", async (c) => {
    const { ano, numero } = await ler(c, edicaoSchema);
    await criar(c.env).criarEdicao(ano, numero);
    return c.json({ ano }, 201);
  });
  rotas.put("/gestao/inscricoes", async (c) => {
    const { ano, aberta } = await ler(c, z.object({ ano: edicaoSchema.shape.ano, aberta: z.boolean() }));
    await criar(c.env).alterarInscricoes(ano, aberta);
    return c.json({ aberta });
  });
  return rotas;
}
