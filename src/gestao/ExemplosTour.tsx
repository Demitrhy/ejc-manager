import { CalendarCheck2, Check, UserRoundCheck } from "lucide-react";

export function ExemplosTour({ etapa }: { etapa: number }) {
  if (etapa === 0) return <div className="amostra-tour">
    <small>Exemplo ilustrativo</small>
    <div className="etapas-tour">{["56 ativos", "32 em pastorais", "45 presentes"].map((s) => <span key={s}>{s}</span>)}</div>
  </div>;
  return (
    <div className="amostra-tour">
      <small>Exemplo ilustrativo</small>
      {etapa === 1 && <div className="turma-tour">
        <strong>10º EJC · 2026</strong>
        <div className="faixas">
          {[10,12,11,12,11].map((n,i) =>
            <span key={i} style={{ flex: n }} title={n + " jovens"}>{n}</span>)}
        </div>
        <span>56 jovens em 5 círculos</span>
      </div>}
      {etapa === 2 && <div className="etapas-tour">
        {["Inscrição", "Avaliação", "Seleção"].map((nome) => (
          <span key={nome}><Check size={16} />{nome}</span>
        ))}
      </div>}
      {etapa === 3 && <div className="turma-tour">
        <strong>Histórico de serviço</strong>
        <p>2026 · Encontrista · Círculo Azul</p><p>2027 · Coordenação de Acolhida</p>
      </div>}
      {etapa === 4 && <div className="turma-tour">
        <strong><UserRoundCheck size={20} /> Círculo Amarelo · 10º EJC</strong>
        <p className="presenca-tour"><Check size={16} /> Presença confirmada às 18h42</p>
      </div>}
      {etapa === 5 && <div className="etapas-tour">
        {["Jan", "Fev", "Mar", "Abr", "Mai", "Jun"].map((mes,i) => (
          <span key={mes}><CalendarCheck2 size={19} color={i === 2 ? "#ba6546" : "#186554"} />
            {mes}</span>
        ))}
      </div>}
    </div>
  );
}
