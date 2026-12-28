import type { Encontrao } from "../shared/calendario";

// Arquivo de datas inteiras. A agenda mensal ainda depende da validação da paróquia.
export function baixarAgenda(encontros: Encontrao[], nome: string) {
  const agora = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const linhas = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//EJC 2027//Encontrões//PT-BR"];

  for (const encontro of encontros) {
    if (encontro.situacao === "cancelado") continue;
    const inicio = new Date(encontro.data + "T00:00:00Z");
    const fim = new Date(inicio);
    fim.setUTCDate(fim.getUTCDate() + 1);
    const status = encontro.situacao === "previsto" ? "TENTATIVE" : "CONFIRMED";
    linhas.push(
      "BEGIN:VEVENT",
      "UID:ejc-2027-encontrao-" + encontro.id + "@" + window.location.hostname,
      "DTSTAMP:" + agora,
      "DTSTART;VALUE=DATE:" + dataCompacta(inicio),
      "DTEND;VALUE=DATE:" + dataCompacta(fim),
      "SUMMARY:Encontrão do EJC" + (status === "TENTATIVE" ? " (data prevista)" : ""),
      "STATUS:" + status,
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    );
  }

  linhas.push("END:VCALENDAR", "");
  const arquivo = new Blob([linhas.join("\r\n")], { type: "text/calendar;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(arquivo);
  link.download = nome + ".ics";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function dataCompacta(data: Date) {
  return data.toISOString().slice(0, 10).replaceAll("-", "");
}
