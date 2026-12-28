import type { Cartao, Entrada } from "../../shared/gestao";
import abrir from "../Scripts/abrirChamada.sql";
import montar from "../Scripts/montarLista.sql";
import fechar from "../Scripts/fecharChamada.sql";
import entrada from "../Scripts/entrada.sql";
import identificar from "../Scripts/identificar.sql";
import confirmar from "../Scripts/confirmarPresenca.sql";
import obter from "../Scripts/obterPresenca.sql";

type Origem = "qr" | "recepcao";
export interface IPresencaRepository {
  abrir(id: number, token: string, duracao: number): Promise<boolean>;
  fechar(id: number, token: string): Promise<boolean>;
  entrada(token: string, hash?: string): Promise<Entrada | null>;
  registrar(token: string, origem: Origem, chave: string): Promise<number | null>;
}

export class PresencaRepository implements IPresencaRepository {
  constructor(private readonly db: D1Database) {}

  async abrir(id: number, token: string, duracao: number) {
    const [resultado] = await this.db.batch([
      this.db.prepare(abrir).bind(id, token, duracao),
      this.db.prepare(montar).bind(id, token),
    ]);
    return resultado!.meta.changes === 1;
  }

  async fechar(id: number, token: string) {
    return (await this.db.prepare(fechar).bind(id, token).run()).meta.changes === 1;
  }

  async entrada(token: string, hash?: string) {
    const evento = await this.db.prepare(entrada).bind(token).first<Pick<Entrada,"data" | "aberta">>();
    if (!evento) return null;
    const cartao = evento.aberta && hash
      ? await this.db.prepare(identificar).bind(token, hash).first<Cartao>()
      : null;
    return { ...evento, cartao };
  }

  async registrar(token: string, origem: Origem, chave: string) {
    const [, registro] = await this.db.batch([
      this.db.prepare(confirmar).bind(token, origem, chave),
      this.db.prepare(obter).bind(token, origem, chave),
    ]);
    const linha = registro!.results[0] as { registrado: number } | undefined;
    return linha?.registrado ?? null;
  }
}
