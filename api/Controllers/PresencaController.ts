import { Hono } from "hono";
import { z } from "zod";
import type { Ambiente } from "../Infrastructure/bindings";
import { ler } from "../Infrastructure/validacao";
import { criarSessao, sair, sessao } from "../Infrastructure/sessao";
import type { IPresencaService } from "../Services/PresencaService";

const evento = z.object({ id: z.number().int().positive() });
const qr = z.object({ token: z.uuid() });

export function presencaController(criar: (ambiente: Ambiente["Bindings"]) => IPresencaService) {
  const rotas = new Hono<Ambiente>();
  rotas.post("/gestao/abrir", async (c) => {
    const dados = await ler(c, evento.extend({ horas: z.number().int().min(1).max(12) }));
    await criar(c.env).abrir(dados.id, dados.horas);
    return c.json({ aberta: true });
  });
  rotas.post("/gestao/fechar", async (c) => {
    const { id, token } = await ler(c, evento.merge(qr));
    await criar(c.env).fechar(id, token);
    return c.json({ aberta: false });
  });
  rotas.post("/gestao/recepcao", async (c) => {
    const { token, jovem } = await ler(c, qr.extend({ jovem: z.uuid() }));
    return c.json({ registrado: await criar(c.env).registrar(token, "recepcao", jovem) });
  });
  rotas.post("/presenca", async (c) => {
    const { token } = await ler(c, qr);
    return c.json(await criar(c.env).consultar(token, await sessao(c, "jovem")));
  });
  rotas.post("/presenca/identificar", async (c) => {
    const { token, codigo, lembrar } = await ler(c, qr.extend({
      codigo: z.string().regex(/^[A-Z2-9]{12}$/), lembrar: z.boolean(),
    }));
    const { chave, entrada } = await criar(c.env).identificar(token, codigo);
    await criarSessao(c, "jovem", chave, lembrar ? 180 * 86400 : 3600);
    return c.json(entrada);
  });
  rotas.post("/presenca/confirmar", async (c) => {
    const { token } = await ler(c, qr);
    const registrado = await criar(c.env).registrar(token, "qr", await sessao(c, "jovem"));
    return c.json({ registrado });
  });
  rotas.delete("/presenca", (c) => {
    sair(c, "jovem");
    return c.json({ saiu: true });
  });
  return rotas;
}
