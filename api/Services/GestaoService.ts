import type { Cadastro, Detalhe, Edicao, Grupo, Painel } from "../../shared/gestao";
import { ehParticipante, prefixoFoto } from "../../shared/gestao";
import { Falha, resumo, conferirFoto } from "../Infrastructure/validacao";
import type { IGestaoRepository } from "../Repositories/GestaoRepository";

export interface IGestaoService {
  painel(ano: number): Promise<Painel>;
  abertas(): Promise<Pick<Edicao, "ano" | "numero" | "liderancas">[]>;
  detalhe(id: string): Promise<Detalhe>;
  foto(id: string): Promise<Uint8Array<ArrayBuffer>>;
  salvar(dados: Cadastro, id?: string, publico?: boolean): Promise<string>;
  removerLider(grupo: Grupo): Promise<void>;
  salvarCirculo(grupo: Grupo): Promise<void>;
  criarEdicao(ano: number, numero: number): Promise<void>;
  alterarInscricoes(ano: number, aberta: boolean): Promise<void>;
  emitirCodigo(id: string): Promise<string>;
}

export class GestaoService implements IGestaoService {
  constructor(private readonly repo: IGestaoRepository, private readonly gestao: number) {}

  async painel(ano: number) {
    return { gestao: this.gestao, ...await this.repo.painel(ano) };
  }

  async abertas() { return this.repo.edicoes(true); }

  async foto(id: string) {
    const imagem = await this.repo.foto(id);
    if (!imagem) throw new Falha("Foto indisponível.", 404);
    return conferirFoto(imagem);
  }

  async detalhe(id: string) {
    const item = await this.repo.obter(id);
    if (!item) throw new Falha("Cadastro não encontrado.", 404);
    return item;
  }

  async salvar(dados: Cadastro, id?: string, publico = false) {
    const anterior = id ? await this.detalhe(id) : null;
    const edicoes = await this.repo.edicoes(publico);
    if (!edicoes.some((e) => e.ano === dados.ano)) throw new Falha("Edição indisponível para este cadastro.");
    const participante = ehParticipante(dados.situacao);
    const hoje = new Date().toISOString().slice(0,10);
    if (dados.nascimento >= hoje || Number(dados.nascimento.slice(0, 4)) >= dados.ano) {
      throw new Falha("Confira a data de nascimento e o ano do EJC.");
    }
    if (participante && dados.ano > this.gestao) throw new Falha("A edição de origem deve ser até o ano da gestão.");
    if (dados.circulo && (anterior?.circulo !== dados.circulo || anterior.ano !== dados.ano || (participante && !ehParticipante(anterior.situacao)))) {
      const grupos = await this.repo.grupos();
      if (!grupos.some((g) => g.ano === dados.ano && g.cor === dados.circulo)) {
        throw new Falha("Crie o círculo com um responsável em Edições e círculos.", 409);
      }
    }
    if (anterior) {
      if (dados.versao !== anterior.versao) throw new Falha("O cadastro mudou. Abra a ficha novamente.", 409);
      if (ehParticipante(anterior.situacao) && (!participante || dados.ano !== anterior.ano)) {
        throw new Falha("Preserve a participação de origem ao atualizar a ficha.", 409);
      }
      if (!ehParticipante(anterior.situacao) && dados.ano !== anterior.ano && anterior.situacao !== "desistente") {
        throw new Falha("Conclua a inscrição atual antes de iniciar outra.");
      }
    } else if (dados.versao) {
      throw new Falha("Identificador de edição inválido.");
    }

    if ((dados.atuacoes.length || dados.negativas.length) && (!participante || dados.ano >= this.gestao)) {
      throw new Falha("O histórico exige participação em uma edição anterior à gestão.");
    }
    if (dados.negativas.some((papel) => dados.atuacoes.some((a) => a.funcao === papel))) {
      throw new Falha("Confira as respostas sobre coordenação e as funções no histórico.");
    }
    const chaves = new Set<string>();
    for (const registro of dados.atuacoes) {
      if (registro.ano <= dados.ano || registro.ano > this.gestao || !edicoes.some((e) => e.ano === registro.ano)) {
        throw new Falha("Escolha uma edição posterior ao EJC de origem e até a gestão atual.");
      }
      if (registro.funcao === "geral") registro.equipe = "";
      else if (!registro.equipe) throw new Falha("Informe a equipe ou pasta da atuação.");
      const chave = [registro.ano, registro.funcao, registro.equipe.toLowerCase()].join("/");
      if (chaves.has(chave)) throw new Falha("Há duas atuações iguais no histórico.");
      chaves.add(chave);
    }
    const nome = dados.nome.normalize("NFD").replace(/\p{M}/gu, "").replace(/\s+/g, " ").toLowerCase();
    const identidade = await resumo([nome, dados.nascimento, dados.telefone].join("|"));
    const jovemId = id ?? crypto.randomUUID();
    const perfil = dados.perfil === undefined ? anterior?.perfil ?? null : dados.perfil;
    if (perfil?.startsWith(prefixoFoto)) conferirFoto(perfil);
    const salvo = await this.repo.salvar({ ...dados, perfil, id: jovemId, identidade, participante });
    if (!salvo && !publico) {
      throw new Falha("Já existe uma ficha com esses dados ou ela mudou. Confira o cadastro antes de continuar.", 409);
    }
    return jovemId;
  }

  async removerLider(grupo: Grupo) {
    if (!await this.repo.removerLider(grupo)) throw new Falha("A liderança mudou. Atualize a edição e confira os nomes.", 409);
  }

  async salvarCirculo(grupo: Grupo) {
    const lider = await this.detalhe(grupo.responsavel);
    if (!ehParticipante(lider.situacao) || lider.ano > grupo.ano ||
        (grupo.ano >= this.gestao && lider.situacao !== "ativo")) {
      throw new Falha("Escolha um encontrista da edição ou de um ano anterior. Para edições atuais e futuras, escolha um jovem ativo.");
    }
    if (!await this.repo.salvarCirculo(grupo, this.gestao)) throw new Falha("Confira a edição e o responsável.", 409);
  }

  async criarEdicao(ano: number, numero: number) {
    if (!(await this.repo.criarEdicao(ano, numero))) throw new Falha("Esse ano ou número de EJC já existe.", 409);
  }

  async alterarInscricoes(ano: number, aberta: boolean) {
    if (ano < this.gestao) throw new Falha("Escolha a edição atual ou futura.");
    if (!(await this.repo.alterarInscricoes(ano, aberta))) throw new Falha("Confira a edição e encerre as outras inscrições abertas.", 409);
  }

  async emitirCodigo(id: string) {
    const alfabeto = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
    const codigo = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => alfabeto[b % 32]).join("");
    if (!(await this.repo.emitir(id, await resumo(codigo)))) throw new Falha("Ative o jovem antes de gerar o código.");
    return codigo;
  }
}
