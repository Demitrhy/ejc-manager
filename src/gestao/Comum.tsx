import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Check, Copy, X } from "lucide-react";
import { cores } from "../../shared/gestao";
import type { Cor } from "../../shared/gestao";

export function Marca() {
  return <a className="marca-ejc" href="/"><img width="43" height="40" src="/ejc.svg" alt="" />EJC <span>2027</span></a>;
}

export function Circulo({ cor }: { cor: Cor | null }) {
  return <span className="cor"><i style={{ backgroundColor: cor ? cores[cor] : "#b0b6af" }} />{cor ?? "Sem círculo"}</span>;
}

export function Modal({ titulo, fechar, children, largo = false }: {
  titulo: string; fechar: () => void; children: ReactNode; largo?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} className={"janela" + (largo ? " larga" : "")} aria-labelledby="titulo-janela"
      onCancel={(e) => { e.preventDefault(); fechar(); }}>
      <div className="titulo-janela">
        <h2 id="titulo-janela">{titulo}</h2>
        <button className="icone" aria-label="Fechar" onClick={fechar}><X size={20} /></button>
      </div>
      {children}
    </dialog>
  );
}

export function Copiar({ valor, titulo = "Copiar link" }: { valor: string; titulo?: string }) {
  const [aviso, setAviso] = useState("");
  const texto = useRef<HTMLInputElement>(null);
  async function copiar() {
    try {
      await navigator.clipboard.writeText(valor);
      setAviso("Copiado");
    } catch {
      texto.current?.select();
      setAviso("Copie o texto selecionado");
    }
  }
  return (
    <div className="copiar">
      <input readOnly value={valor} ref={texto} aria-label={titulo} onFocus={(e) => e.currentTarget.select()} />
      <button className="secundario" type="button" onClick={() => void copiar()}>
        {aviso === "Copiado" ? <Check size={16} /> : <Copy size={16} />}{aviso || titulo}
      </button>
    </div>
  );
}

export function Alerta({ texto }: { texto: string }) {
  return texto ? <p className="erro" role="alert">{texto}</p> : null;
}
