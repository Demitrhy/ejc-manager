import type { Entrada } from "../../shared/gestao";
import type { IPresencaRepository } from "../Repositories/PresencaRepository";
import { Falha, resumo } from "../Infrastructure/validacao";

export interface IPresencaService {
  abrir(id: number, horas: number): Promise<void>;
  fechar(id: number, token: string): Promise<void>;
  consultar(token: string, chave?: string): Promise<Entrada>;
  identificar(token: string, codigo: string): Promise<{ entrada: Entrada; chave: string }>;
  registrar(token: string, origem: "qr" | "recepcao", chave?: string): Promise<number>;
}

export class PresencaService implements IPresencaService {
  constructor(private readonly repo: IPresencaRepository) {}

  async abrir(id: number, horas: number) {
    if (!await this.repo.abrir(id, crypto.randomUUID(), horas * 3600)) {
      throw new Falha("Confira se o Encontrão já está aberto ou foi cancelado.", 409);
    }
  }

  async fechar(id: number, token: string) {
    if (!await this.repo.fechar(id, token)) throw new Falha("Esta chamada já mudou. Atualize a tela.", 409);
  }

  async consultar(token: string, chave?: string) {
    const entrada = await this.repo.entrada(token, chave);
    if (!entrada) throw new Falha("QR Code inválido ou substituído. Procure a recepção.", 404);
    return entrada;
  }

  async identificar(token: string, codigo: string) {
    const chave = await resumo(codigo);
    const entrada = await this.consultar(token, chave);
    if (!entrada.aberta) throw new Falha("A frequência está fechada.", 409);
    if (!entrada.cartao) throw new Falha("Confira seu código pessoal ou procure a recepção.", 403);
    return { entrada, chave };
  }

  async registrar(token: string, origem: "qr" | "recepcao", chave?: string) {
    if (!chave) throw new Falha("Identifique-se novamente.", 401);
    const horario = await this.repo.registrar(token, origem, chave);
    if (!horario) throw new Falha("A frequência está fechada ou o cadastro precisa de conferência.", 409);
    return horario;
  }
}
