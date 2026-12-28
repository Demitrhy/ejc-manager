import type { Context } from "hono";
import type { Ambiente } from "../Infrastructure/bindings";
import type { IEncontraoService } from "../Services/EncontraoService";

export class EncontraoController {
  constructor(private readonly service: IEncontraoService) {}

  async listar(c: Context<Ambiente>) {
    const ano = c.req.query("ano") ?? "2027";
    if (!/^[2-9]\d{3}$/.test(ano)) {
      return c.json({ erro: "Informe um ano entre 2000 e 9999." }, 400);
    }

    const calendario = await this.service.consultarCalendario(Number(ano));
    c.header("Cache-Control", "no-store");
    return c.json(calendario);
  }
}
