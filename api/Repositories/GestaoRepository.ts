import type { Cadastro, Detalhe, Edicao, Evento, Esperado, Resumo } from "../../shared/gestao";
import edicoes from "../Scripts/edicoes.sql";
import abertas from "../Scripts/edicoesAbertas.sql";
import resumoJovens from "../Scripts/resumoJovens.sql";
import porId from "../Scripts/jovemPorId.sql";
import cadastrar from "../Scripts/cadastrarJovem.sql";
import atualizar from "../Scripts/atualizarJovem.sql";
import inscrever from "../Scripts/inscricaoJovem.sql";
import limpar from "../Scripts/removerAtuacoes.sql";
import historico from "../Scripts/gravarAtuacoes.sql";
import incluir from "../Scripts/adicionarEdicao.sql";
import gerar from "../Scripts/calendarioAnual.sql";
import inscricoes from "../Scripts/alterarInscricoes.sql";
import credencial from "../Scripts/emitirCodigo.sql";
import chamadas from "../Scripts/listarChamadas.sql";
import frequencia from "../Scripts/listarFrequencia.sql";

type Registro = Cadastro & { id: string; identidade: string; participante: boolean };
type Linha = Omit<Detalhe, "endereco" | "pastorais" | "atuacoes" | "inscricoes" | "negativas"> & {
  negativas: string; endereco: string; pastorais: string; atuacoes: string; inscricoes: string;
};

export interface IGestaoRepository {
  painel(ano: number): Promise<{ edicoes: Edicao[]; jovens: Resumo[]; eventos: Evento[]; frequencia: Esperado[] }>;
  edicoes(abertas?: boolean): Promise<Edicao[]>;
  obter(id: string): Promise<Detalhe | null>;
  salvar(item: Registro): Promise<boolean>;
  criarEdicao(ano: number, numero: number): Promise<boolean>;
  alterarInscricoes(ano: number, aberta: boolean): Promise<boolean>;
  emitir(id: string, hash: string): Promise<boolean>;
}

export class GestaoRepository implements IGestaoRepository {
  constructor(private readonly db: D1Database) {}

  async painel(ano: number) {
    const [ed, pessoas, eventos, registros] = await this.db.batch([
      this.db.prepare(edicoes), this.db.prepare(resumoJovens),
      this.db.prepare(chamadas).bind(ano), this.db.prepare(frequencia).bind(ano),
    ]);
    return {
      edicoes: ed!.results as Edicao[], jovens: pessoas!.results as Resumo[],
      eventos: eventos!.results as Evento[], frequencia: registros!.results as Esperado[],
    };
  }

  async edicoes(somenteAbertas = false) {
    return (await this.db.prepare(somenteAbertas ? abertas : edicoes).all<Edicao>()).results;
  }

  async obter(id: string): Promise<Detalhe | null> {
    const linha = await this.db.prepare(porId).bind(id).first<Linha>();
    if (!linha) return null;
    const historico: Detalhe["inscricoes"] = JSON.parse(linha.inscricoes);
    return {
      ...linha, ano: linha.ano ?? historico[0]?.ano, situacao: linha.situacao ?? historico[0]?.situacao,
      inscricoes: historico, negativas: JSON.parse(linha.negativas), endereco: JSON.parse(linha.endereco),
      pastorais: JSON.parse(linha.pastorais), atuacoes: JSON.parse(linha.atuacoes),
    };
  }

  async salvar(j: Registro) {
    const versao = crypto.randomUUID();
    const params = [
      j.id, j.identidade, versao, j.nome, j.chamado, j.sexo, j.nascimento, j.telefone,
      JSON.stringify(j.endereco), j.comunidade, JSON.stringify(j.pastorais),
      j.participante ? j.ano : null, j.circulo, j.participante ? j.situacao : null, JSON.stringify(j.negativas),
    ];
    const jovem = j.versao
      ? this.db.prepare(atualizar).bind(...params, j.versao)
      : this.db.prepare(cadastrar).bind(...params);
    // A versão nova também condiciona as escritas filhas em caso de disputa ou duplicidade.
    const comandos = [jovem];
    if (!j.participante || j.versao) {
      comandos.push(this.db.prepare(inscrever).bind(j.id, versao, j.ano, j.participante ? "participou" : j.situacao));
    }
    if (j.versao) comandos.push(this.db.prepare(limpar).bind(j.id, versao));
    if (j.atuacoes.length) comandos.push(this.db.prepare(historico).bind(j.id, versao, JSON.stringify(j.atuacoes)));
    const [alteracao] = await this.db.batch(comandos);
    return alteracao!.meta.changes === 1;
  }

  async criarEdicao(ano: number, numero: number) {
    const [edicao] = await this.db.batch([
      this.db.prepare(incluir).bind(ano, numero), this.db.prepare(gerar).bind(ano),
    ]);
    return edicao!.meta.changes === 1;
  }

  async alterarInscricoes(ano: number, aberta: boolean) {
    return (await this.db.prepare(inscricoes).bind(ano, Number(aberta)).run()).meta.changes === 1;
  }

  async emitir(id: string, hash: string) {
    return (await this.db.prepare(credencial).bind(id, hash).run()).meta.changes === 1;
  }
}
