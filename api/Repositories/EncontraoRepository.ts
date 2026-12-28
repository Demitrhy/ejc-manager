import type { Encontrao } from "../../shared/calendario";
import listarPorAno from "../Scripts/listarEncontroes.sql";

export interface IEncontraoRepository {
  listarPorAno(ano: number): Promise<Encontrao[]>;
}

export class EncontraoRepository implements IEncontraoRepository {
  constructor(private readonly db: D1Database) {}

  async listarPorAno(ano: number): Promise<Encontrao[]> {
    const { results } = await this.db.prepare(listarPorAno).bind(ano).all<Encontrao>();
    return results;
  }
}
