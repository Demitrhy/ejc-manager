import { useEffect, useRef } from "react";
import { CalendarDays, CalendarPlus, Clock, MapPin, X } from "lucide-react";
import type { Encontrao } from "../shared/calendario";
import { baixarAgenda } from "./agenda";
import { formatarData } from "./datas";

type Props = {
  evento: Encontrao;
  fechar: () => void;
};

export function Detalhes({ evento, fechar }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const { extensa, semana, ano } = formatarData(evento.data);
  const status = { previsto: "Data prevista", confirmado: "Confirmado", cancelado: "Cancelado" };

  useEffect(() => {
    dialogo.current?.showModal();
  }, []);

  return (
    <dialog ref={dialogo} aria-labelledby="titulo-detalhes" onClose={fechar}
      onClick={(e) => { if (e.target === e.currentTarget) dialogo.current?.close(); }}>
      <article className="detalhes">
        <button className="fechar" aria-label="Fechar detalhes" onClick={() => dialogo.current?.close()}>
          <X size={20} />
        </button>
        <p className="rotulo">Encontrão do EJC</p>
        <h2 id="titulo-detalhes">{extensa} de {ano}</h2>
        <p><CalendarDays /> {semana} · {status[evento.situacao]}</p>
        <p><Clock /> {evento.horario ?? "Horário a confirmar"}</p>
        <p><MapPin /> {evento.local ?? "Local a confirmar"}</p>
        {evento.situacao !== "cancelado" && (
          <button className="acao" onClick={() => baixarAgenda([evento], "encontrao-" + evento.data)}>
            <CalendarPlus size={18} /> Adicionar à agenda
          </button>
        )}
      </article>
    </dialog>
  );
}
