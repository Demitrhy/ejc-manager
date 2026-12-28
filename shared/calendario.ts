export type Encontrao = {
  id: number;
  data: string;
  situacao: "previsto" | "confirmado" | "cancelado";
  horario: string | null;
  local: string | null;
};

export type Calendario = {
  ano: number;
  encontroes: Encontrao[];
};
