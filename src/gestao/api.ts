export class ErroAPI extends Error {
  constructor(mensagem: string, readonly status: number) {
    super(mensagem);
  }
}

export async function api<T>(rota: string, dados?: unknown, metodo = dados === undefined ? "GET" : "POST"): Promise<T> {
  if (import.meta.env.MODE === "previa") {
    const { simular } = await import("../previa/dados");
    return simular(rota, dados, metodo) as T;
  }
  const resposta = await fetch("/api/" + rota, {
    method: metodo, cache: "no-store", headers: { "Content-Type": "application/json" },
    body: dados === undefined ? undefined : JSON.stringify(dados),
  });
  if (resposta.status === 401 && rota.startsWith("gestao/")) {
    window.dispatchEvent(new Event("ejc-expirou"));
  }
  const conteudo = await resposta.json().catch(() => null);
  if (!resposta.ok || !conteudo) {
    throw new ErroAPI(conteudo?.erro ?? "Serviço indisponível. Tente novamente.", resposta.status);
  }
  return conteudo;
}

export function mensagem(erro: unknown) {
  if (erro instanceof ErroAPI) return erro.message;
  return "Confira sua conexão e tente novamente.";
}

export function normalizar(texto: string) {
  return texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
}

export function percentual(parte: number, total: number) {
  return total ? (100 * parte / total).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "%" : "—";
}

export const hora = (segundos: number) => new Date(segundos * 1000)
  .toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
