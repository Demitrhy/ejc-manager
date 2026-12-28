import type { Encontrao } from "../shared/calendario";

const diaDaSemana = new Intl.DateTimeFormat("pt-BR", { weekday: "long", timeZone: "UTC" });
const nomeDoMes = new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "UTC" });

export function formatarData(data: string) {
  // Datas do calendário são dias civis. Não converter meia-noite UTC para a hora local.
  const instante = new Date(data + "T00:00:00Z");
  const mes = nomeDoMes.format(instante);
  const dia = String(instante.getUTCDate());
  return {
    dia: dia.padStart(2, "0"),
    mes: mes.charAt(0).toUpperCase() + mes.slice(1),
    semana: diaDaSemana.format(instante),
    extensa: dia + " de " + mes,
    ano: instante.getUTCFullYear(),
  };
}

export function proximoEncontro(encontroes: Encontrao[]) {
  const agora = new Date();
  const hoje = [
    agora.getFullYear(),
    String(agora.getMonth() + 1).padStart(2, "0"),
    String(agora.getDate()).padStart(2, "0"),
  ].join("-");
  return encontroes.find((item) => item.data >= hoje && item.situacao !== "cancelado");
}
