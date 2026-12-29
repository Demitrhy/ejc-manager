import { ladoFoto, limiteFoto, prefixoFoto } from "../../shared/gestao";
import type { Context } from "hono";
import type { ZodType } from "zod";
import type { Ambiente } from "./bindings";

export class Falha extends Error {
  constructor(mensagem: string, readonly status: 400 | 401 | 403 | 404 | 409 | 429 | 503 = 400) {
    super(mensagem);
  }
}

// A ficha aceita o JPEG quadrado produzido pelo seletor de perfil.
export function conferirFoto(uri: string): Uint8Array<ArrayBuffer> {
  const falha = new Falha("Foto inválida. Envie novamente ou escolha um avatar.");
  if (!uri.startsWith(prefixoFoto)) throw falha;
  let dados: string;
  try {
    dados = atob(uri.slice(prefixoFoto.length));
  } catch {
    throw falha;
  }
  if (dados.length > limiteFoto || !dados.startsWith("\xff\xd8\xff") || !dados.endsWith("\xff\xd9")) throw falha;
  const bytes = Uint8Array.from(dados, (c) => c.charCodeAt(0));
  const cabecalho = new DataView(bytes.buffer);
  // Verifica as dimensões no marcador de quadro antes dos dados comprimidos.
  for (let pos = 2; pos + 10 < bytes.length && bytes[pos] === 0xff;) {
    const marcador = bytes[pos + 1];
    const tamanho = cabecalho.getUint16(pos + 2);
    if (marcador === 0xda || tamanho < 2 || pos + 2 + tamanho > bytes.length) break;
    if (marcador === 0xc0 || marcador === 0xc2) {
      if (tamanho >= 11 && cabecalho.getUint16(pos + 5) === ladoFoto && cabecalho.getUint16(pos + 7) === ladoFoto) return bytes;
      break;
    }
    pos += 2 + tamanho;
  }
  throw falha;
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
