import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Printer, ScanLine, Smartphone, RotateCcw } from "lucide-react";
import type { Evento } from "../../shared/gestao";
import { Presenca } from "../gestao/Publico";
import { Cartaz } from "../gestao/Cartaz";
import { codigoExemplo, leitorExemplo, painelExemplo, simular } from "./dados";

function proximo() {
  const eventos = painelExemplo().eventos;
  return eventos.find((e) => e.id === Number(location.hash.split("/")[1])) ?? eventos.find((e) => e.aberta) ?? eventos[0]!;
}

export function Celular() {
  const [evento] = useState<Evento>(proximo);
  const [etapa,mudar] = useState<"camera" | "identificar" | "confirmar">(
    location.hash.startsWith("#celular") ? "confirmar" : "camera");
  const [pronto,setPronto] = useState(false);
  const [, atualizar] = useState(0);
  const lista = painelExemplo().frequencia.filter((j) => j.eventoId === evento.id);
  const total = lista.filter((j) => j.registrado).length;
  const confirmado = !!lista.find((j) => j.id === "11")?.registrado;
  const link = "#presencas/" + evento.id;
  if (!evento.aberta || !evento.token) return <section className="portal-sem-qr">
    <h1>Chamada encerrada</h1><a className="acao" href={link}>Abrir outra chamada <ArrowRight size={16}/></a>
  </section>;
  return <main className="recepcao-demo">
    <div className="topo-poster">
      <a href="#site" className="link"><ArrowLeft size={17}/> Voltar à visão geral</a>
      <button disabled={!pronto} className="secundario" onClick={() => window.print()}><Printer size={17} /> Imprimir cartaz</button>
    </div>
    <div className="cenario">
      <section>
        <p className="legenda">Na entrada · Cartaz da recepção</p>
        <Cartaz evento={evento} pronto={setPronto} />
      </section>
      <section className="telefone-demo">
        <p className="legenda">No celular do jovem</p>
        <div className="aparelho">
          <i aria-hidden="true" />
          {etapa === "camera" ? <div className="scanner">
            <span><ScanLine size={48}/></span>
            <h2>Vamos marcar presença?</h2>
            <p>Simule a leitura do cartaz para conferir o nome, o círculo e a edição do jovem.</p>
            <button className="acao" onClick={() => { leitorExemplo(); mudar("confirmar"); }}>
              <Smartphone size={18}/>Simular leitura do QR
            </button>
            <button className="link" onClick={() => {
              simular("presenca", {}, "DELETE"); mudar("identificar");
            }}>Simular primeiro acesso</button>
          </div> : <Presenca eventoDemo={evento.token} codigoDemo={codigoExemplo} atualizar={() => atualizar((valor) => valor + 1)} />}
        </div>
        <div className="resultado-demo" aria-live="polite">
          <span><Check size={16} />{total} de {lista.length} presentes</span>
          <a className="link" href={link}>Ver chamada <ArrowRight size={15} /></a>
        </div>
        {etapa === "identificar" && <p className="ajuda centro">Código de exemplo <b>{codigoExemplo}</b></p>}
        {etapa !== "camera" && <button className="link voltar-leitor" onClick={() => mudar("camera")}>
          <RotateCcw size={14} /> {confirmado ? "Simular nova leitura" : "Voltar à câmera"}
        </button>}
      </section>
    </div>
    <p className="rodape-previa">O QR abre a tela de confirmação quando a prévia está em um endereço acessível ao celular. Os dados são fictícios.</p>
  </main>;
}
