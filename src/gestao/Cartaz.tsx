import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { circulos, cores } from "../../shared/gestao";
import type { Evento } from "../../shared/gestao";
import { formatarData } from "../datas";
import { hora } from "./api";
import { Alerta } from "./Comum";
import "./cartaz.css";

type Props = { evento: Evento; pronto?: (valor: boolean) => void };
export function linkChamada(evento: Evento) {
  if (import.meta.env.MODE === "previa") {
    return new URL("#celular/" + evento.id, location.href).href;
  }
  return location.origin + "/presenca#" + evento.token;
}

export function Cartaz({ evento, pronto }: Props) {
  const [imagem,setImagem] = useState("");
  const [erro,setErro] = useState("");
  const { extensa, ano } = formatarData(evento.data);
  const destino = linkChamada(evento);
  useEffect(() => {
    let atual = true;
    setErro(""); setImagem(""); pronto?.(false);
    QRCode.toDataURL(destino, { width: 960, margin: 4, errorCorrectionLevel: "M",
      color: { dark:"#102f2b", light:"#ffffff" } }).then((valor) => {
      if (atual) { setImagem(valor); pronto?.(true); }
    }).catch(() => { if (atual) setErro("Erro ao gerar o QR Code. Abra a chamada novamente."); });
    return () => { atual = false; };
  }, [destino, pronto]);
  return (
    <article className="poster cartaz-ejc">
      <div className="faixa-cartaz" />
      <img className="simbolo-ejc" width="46" height="43" src="/ejc.svg" alt="" />
      <p className="igrejinha">Paróquia Nossa Senhora da Assunção</p>
      <h2>EJC {ano}</h2>
      <h3>Encontrão dos Jovens</h3>
      <p className="data-cartaz">{extensa} de {ano}</p>
      <div className="caixa-qr">
        {imagem ? <img className="qr" width="960" height="960" src={imagem} alt="QR Code do Encontrão" />
          : <p className="qr-gerando">{erro || "Preparando cartaz…"}</p>}
      </div>
      <strong className="convite">Confirme sua presença</strong>
      <p className="orientacao">Aponte a câmera, confira seu nome<br />e toque em confirmar.</p>
      <div className="pontos">{circulos.map((cor) => <i key={cor} style={{ backgroundColor: cores[cor] }} />)}</div>
      <div className="rodape-cartaz">
        {import.meta.env.MODE === "previa" ? "Cartaz de demonstração · Dados fictícios" :
          evento.limite ? "Chamada aberta até " + hora(evento.limite) : "Equipe Dirigente " + ano}
      </div>
      <Alerta texto={erro} />
    </article>
  );
}
