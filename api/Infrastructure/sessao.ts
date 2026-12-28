import type { Context } from "hono";
import { deleteCookie, getSignedCookie, setSignedCookie } from "hono/cookie";
import type { Ambiente } from "./bindings";
import { Falha, resumo } from "./validacao";

type Perfil = "equipe" | "jovem";
type Requisicao = Context<Ambiente>;

function segredo(c: Requisicao) {
  const valor = c.env.EJC_ADMIN_SECRET;
  if (!valor || valor.length < 20) throw new Falha("A equipe precisa configurar o acesso deste ambiente.", 503);
  return valor;
}

function opcoes(c: Requisicao) {
  const url = new URL(c.req.url);
  return {
    path: "/api", httpOnly: true, sameSite: "Lax" as const,
    secure: !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) || url.protocol === "https:",
  };
}

export async function entrar(c: Requisicao, chave: string) {
  const comparar = async (valor: string) => new TextEncoder().encode(await resumo(valor));
  const [informada, configurada] = await Promise.all([comparar(chave), comparar(segredo(c))]);
  if (!crypto.subtle.timingSafeEqual(informada, configurada)) throw new Falha("Chave de acesso inválida.", 401);
  await criarSessao(c, "equipe", "gestao", 8 * 3600);
}

export async function criarSessao(c: Requisicao, perfil: Perfil, valor: string, duracao: number) {
  const expira = Math.floor(Date.now() / 1000) + duracao;
  await setSignedCookie(c, "ejc_" + perfil, perfil + "-" + segredo(c), valor + ":" + expira,
    { ...opcoes(c), maxAge: duracao });
}

export async function sessao(c: Requisicao, perfil: Perfil) {
  const cookie = await getSignedCookie(c, perfil + "-" + segredo(c), "ejc_" + perfil);
  if (!cookie) return;
  const [valor, limite] = cookie.split(":");
  if (Number(limite) > Date.now() / 1000) return valor;
}

export function sair(c: Requisicao, perfil: Perfil) {
  deleteCookie(c, "ejc_" + perfil, opcoes(c));
}
