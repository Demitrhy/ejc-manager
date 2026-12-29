import { useEffect, useRef, useState } from "react";
import { CheckCircle2, MapPin, Pencil, RefreshCw } from "lucide-react";
import type { Ficha } from "../../shared/gestao";

type Local = Ficha["endereco"];
type Props = { valor: Local; mudar: (valor: Local) => void };
type EnderecoCep = Pick<Local, "rua" | "bairro" | "cidade" | "uf">;
type ResultadoCep = {
  erro?: boolean | string;
  logradouro?: string; bairro?: string; localidade?: string; uf?: string;
  street?: string; neighborhood?: string; city?: string; state?: string;
};
const vazio = { rua: "", bairro: "", cidade: "", uf: "" };

function completo(local: EnderecoCep) {
  return !!(local.rua.trim() && local.bairro.trim() && local.cidade.trim() && /^[A-Z]{2}$/.test(local.uf));
}

async function buscarEndereco(cep: string, sinal: AbortSignal): Promise<EnderecoCep> {
  if (import.meta.env.MODE === "previa" && cep === "01001000") {
    return { rua: "Praça da Sé", bairro: "Sé", cidade: "São Paulo", uf: "SP" };
  }
  const servicos = ["https://viacep.com.br/ws/" + cep + "/json/", "https://brasilapi.com.br/api/cep/v1/" + cep];
  let parcial: EnderecoCep | undefined;
  for (const url of servicos) {
    if (sinal.aborted) throw new Error("Busca cancelada.");
    const controle = new AbortController();
    const cancelar = () => controle.abort();
    sinal.addEventListener("abort", cancelar, { once: true });
    const limite = window.setTimeout(cancelar, 4500);
    try {
      const resposta = await fetch(url, { signal: controle.signal, referrerPolicy: "no-referrer" });
      if (!resposta.ok) continue;
      const dados: ResultadoCep = await resposta.json();
      if (dados.erro) continue;
      const local = {
        rua: (dados.logradouro ?? dados.street ?? "").trim(),
        bairro: (dados.bairro ?? dados.neighborhood ?? "").trim(),
        cidade: (dados.localidade ?? dados.city ?? "").trim(),
        uf: (dados.uf ?? dados.state ?? "").trim().toUpperCase(),
      };
      if (completo(local)) return local;
      if (local.cidade && local.uf && (!parcial || local.rua)) parcial = local;
    } catch {
      if (sinal.aborted) throw new Error("Busca cancelada.");
    } finally {
      window.clearTimeout(limite);
      sinal.removeEventListener("abort", cancelar);
    }
  }
  if (parcial) return parcial;
  throw new Error("Confira o CEP ou preencha o endereço manualmente.");
}

export function Endereco({ valor, mudar }: Props) {
  const [estado, definir] = useState<"inicial" | "buscando" | "manual" | "erro" | "geral" | "pronto">(
    completo(valor) ? "pronto" : valor.cep.length === 8 ? "manual" : "inicial",
  );
  const pedido = useRef<AbortController | null>(null);
  const atual = useRef(valor);
  atual.current = valor;
  useEffect(() => () => pedido.current?.abort(), []);

  async function consultar(cep: string) {
    pedido.current?.abort();
    const controle = new AbortController();
    pedido.current = controle;
    definir("buscando");
    try {
      const endereco = await buscarEndereco(cep, controle.signal);
      if (controle.signal.aborted || pedido.current !== controle) return;
      mudar({ ...atual.current, cep, ...endereco });
      definir(completo(endereco) ? "pronto" : "geral");
    } catch {
      if (!controle.signal.aborted) definir("erro");
    } finally {
      if (pedido.current === controle) pedido.current = null;
    }
  }

  function digitar(texto: string) {
    const cep = texto.replace(/\D/g,"").slice(0,8);
    if (cep === valor.cep) return;
    pedido.current?.abort();
    definir("inicial");
    mudar({ ...valor, ...vazio, cep });
    if (cep.length === 8) void consultar(cep);
  }

  function campo(chave: keyof Local, titulo: string, tamanho = 120, largo = false) {
    return <label className={largo ? "inteiro" : ""}>{titulo}
      <input value={valor[chave]} maxLength={tamanho} required={chave !== "complemento"}
        placeholder={chave === "complemento" ? "Apto., bloco ou referência" : chave === "numero" ? "Ex. 123" : undefined}
        pattern={chave === "uf" ? "[A-Z]{2}" : undefined}
        onChange={(e) => mudar({ ...valor, [chave]: chave === "uf" ? e.target.value.toUpperCase() : e.target.value })} />
    </label>;
  }

  const manual = ["geral","erro","manual"].includes(estado);
  return <div className="campos endereco-cep">
    <label>CEP
      <input type="text" inputMode="numeric" autoComplete="postal-code" placeholder="00000-000" required
        pattern="[0-9]{5}-[0-9]{3}" value={valor.cep.replace(/^(\d{5})(\d+)/, "$1-$2")}
        onChange={(e) => digitar(e.target.value)} />
    </label>
    <div className="ajuda status-cep" role="status">
      {estado === "inicial" && "Digite os 8 números do CEP para preencher o endereço."}
      {estado === "buscando" && "Buscando endereço…"}
      {estado === "pronto" && <span><CheckCircle2 size={16}/> Endereço preenchido</span>}
      {estado === "geral" && "CEP geral. Complete os campos em branco."}
      {estado === "manual" && "Confira o endereço e faça os ajustes."}
      {estado === "erro" && "Confira o CEP ou preencha o endereço manualmente."}
      {manual && <button type="button" className="link" disabled={valor.cep.length !== 8}
        onClick={() => void consultar(valor.cep)}><RefreshCw size={14}/> Buscar novamente</button>}
      {import.meta.env.MODE === "previa" && estado === "inicial" &&
        <button type="button" className="link" onClick={() => digitar("01001000")}>Usar CEP de exemplo · 01001-000</button>}
    </div>
    {estado === "pronto" && <div className="inteiro endereco-encontrado">
      <MapPin size={20}/>
      <div><strong>{valor.rua}</strong><span>{valor.bairro} · {valor.cidade} / {valor.uf}</span></div>
      <button type="button" className="link" onClick={() => definir("manual")}><Pencil size={14}/> Corrigir</button>
    </div>}
    {campo("numero","Número da casa",20)}
    {campo("complemento","Complemento (opcional)")}
    {manual && <>
      {campo("rua","Rua ou avenida",120,true)}
      {campo("bairro","Bairro",120,true)}
      {campo("cidade","Cidade")}{campo("uf","UF",2)}
    </>}
  </div>;
}
