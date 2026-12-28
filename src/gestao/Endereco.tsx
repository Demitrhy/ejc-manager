import { useEffect, useRef, useState } from "react";
import type { Ficha } from "../../shared/gestao";

type Local = Ficha["endereco"];
type Props = { valor: Local; mudar: (valor: Local) => void };
type ResultadoCep = { erro?: boolean; logradouro?: string; bairro?: string; localidade?: string; uf?: string };

export function Endereco({ valor, mudar }: Props) {
  const [aviso, setAviso] = useState("");
  const pedido = useRef<AbortController | null>(null);
  const atual = useRef(valor);
  atual.current = valor;
  useEffect(() => () => pedido.current?.abort(), []);

  async function consultar(cep: string) {
    if (import.meta.env.MODE === "previa") {
      const { exemploCep } = await import("../previa/dados");
      if (atual.current.cep !== cep) return;
      if (cep === exemploCep.cep) {
        mudar({ ...atual.current, ...exemploCep });
        setAviso("Endereço fictício. Confira o número.");
      } else setAviso("Na prévia, use 60000-000 ou preencha manualmente.");
      return;
    }
    pedido.current?.abort();
    const controle = new AbortController();
    pedido.current = controle;
    setAviso("Buscando endereço…");
    try {
      const resp = await fetch("https://viacep.com.br/ws/" + cep + "/json/", {
        signal: AbortSignal.any([controle.signal, AbortSignal.timeout(6000)]), referrerPolicy: "no-referrer",
      });
      if (!resp.ok) throw new Error();
      const dados: ResultadoCep = await resp.json();
      if (controle.signal.aborted || atual.current.cep !== cep) return;
      if (dados.erro) throw new Error();
      mudar({
        ...atual.current,
        rua: dados.logradouro || atual.current.rua, bairro: dados.bairro || atual.current.bairro,
        cidade: dados.localidade || atual.current.cidade, uf: dados.uf || atual.current.uf,
      });
      setAviso("Confira o endereço e complete os campos que faltam.");
    } catch {
      if (!controle.signal.aborted) setAviso("Preencha o endereço manualmente ou confira o CEP.");
    }
  }

  function campo(chave: keyof Local, titulo: string, tamanho = 120, largo = false) {
    return (
      <label className={largo ? "inteiro" : ""}>{titulo}
        <input value={valor[chave]} maxLength={tamanho} required={chave !== "complemento"}
          pattern={chave === "uf" ? "[A-Z]{2}" : undefined}
          onChange={(e) => {
            if (chave !== "numero" && chave !== "complemento") {
              pedido.current?.abort();
              setAviso("");
            }
            mudar({ ...valor, [chave]: chave === "uf" ? e.target.value.toUpperCase() : e.target.value });
          }} />
      </label>
    );
  }

  return (
    <div className="campos">
      <label>CEP
        <input inputMode="numeric" autoComplete="postal-code" placeholder="00000-000" required
          maxLength={9} pattern="[0-9]{5}-[0-9]{3}" value={valor.cep.replace(/^(\d{5})(\d+)/, "$1-$2")}
          onChange={(e) => {
            const cep = e.target.value.replace(/\D/g,"").slice(0, 8);
            pedido.current?.abort();
            setAviso("");
            mudar({ ...valor, cep });
            if (cep.length === 8) void consultar(cep);
          }} />
      </label>
      <p className="ajuda" role="status">{aviso || "O CEP preenche a rua, o bairro e a cidade."}</p>
      {campo("rua", "Rua ou avenida", 120, true)}
      {campo("numero", "Número", 20)}{campo("complemento", "Complemento (opcional)")}
      {campo("bairro", "Bairro")}{campo("cidade", "Cidade")}{campo("uf", "UF", 2)}
    </div>
  );
}
