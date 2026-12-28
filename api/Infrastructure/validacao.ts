import type { Context } from "hono";
import type { ZodType } from "zod";
import type { Ambiente } from "./bindings";

export class Falha extends Error {
  constructor(mensagem: string, readonly status: 400 | 401 | 403 | 404 | 409 | 429 | 503 = 400) {
    super(mensagem);
  }
}

export async function ler<T>(c: Context<Ambiente>, schema: ZodType<T>): Promise<T> {
  const dados = await c.req.json().catch(() => null);
  const resultado = schema.safeParse(dados);
  if (!resultado.success) {
    const erro = resultado.error.issues[0];
    throw new Falha("Confira o campo " + (erro?.path.join(".") || "informado") + ".");
  }
  return resultado.data;
}

export async function resumo(valor: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(valor));
  return Array.from(new Uint8Array(digest), (n) => n.toString(16).padStart(2, "0")).join("");
}
