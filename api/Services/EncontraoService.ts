import type { Calendario } from "../../shared/calendario";
import type { IEncontraoRepository } from "../Repositories/EncontraoRepository";

export interface IEncontraoService {
  consultarCalendario(ano: number): Promise<Calendario>;
}

export class EncontraoService implements IEncontraoService {
  constructor(private readonly repository: IEncontraoRepository) {}

  async consultarCalendario(ano: number): Promise<Calendario> {
    const encontroes = await this.repository.listarPorAno(ano);
    return { ano, encontroes };
  }
}
