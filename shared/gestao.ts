import { z } from "zod";
import type { Encontrao } from "./calendario";

export const circulos = ["Amarelo", "Azul", "Laranja", "Verde", "Vermelho"] as const;
export const cores = {
  Amarelo: "#e7ad13", Azul: "#4082d9", Laranja: "#eb812e", Verde: "#3caa76", Vermelho: "#db5654",
};
export const rotulos = {
  inscrito: "Inscrito", avaliacao: "Em avaliação", selecionado: "Selecionado", desistente: "Desistente",
  ativo: "Ativo", afastado: "Afastado", inativo: "Inativo", participou: "Participou",
};
export const funcoes = {
  servico: "Serviu na equipe", coordenacao: "Coordenador de equipe",
  geral: "Coordenador Geral", dirigente: "Equipe Dirigente",
};

const ano = z.number().int().min(1950).max(2100);
const texto = z.string().trim().max(120);
export const avatares = ["avatar-1", "avatar-2", "avatar-3", "avatar-4", "avatar-5", "avatar-6"] as const;
export const prefixoFoto = "data:image/jpeg;base64,";
export const ladoFoto = 320;
export const limiteFoto = 64 * 1024;
export const maxCaracteresFoto = prefixoFoto.length + 4 * Math.ceil(limiteFoto / 3);

export const fichaSchema = z.object({
  perfil: z.union([z.enum(avatares), z.string().startsWith(prefixoFoto).max(maxCaracteresFoto)]).nullable().optional(),
  nome: texto.min(3).regex(/^\S+\s+\S+/u, "Informe o nome completo."),
  chamado: texto.min(1).max(60),
  sexo: z.enum(["F", "M", "N"]),
  nascimento: z.iso.date(),
  telefone: z.string().regex(/^[1-9]\d{9,10}$/, "Informe o telefone com DDD."),
  endereco: z.object({
    cep: z.string().regex(/^\d{8}$/, "Informe os oito dígitos do CEP."),
    rua: texto.min(1), numero: texto.min(1).max(20), complemento: texto.optional().default(""),
    bairro: texto.min(1), cidade: texto.min(1), uf: z.string().regex(/^[A-Z]{2}$/),
  }),
  comunidade: texto.min(1),
  pastorais: z.array(texto.min(1).max(75)).max(20),
});
export const inscricaoSchema = fichaSchema.extend({ ano, circulo: z.enum(circulos).nullable().default(null) });
export const cadastroSchema = fichaSchema.extend({
  ano, versao: z.string().uuid().optional(),
  situacao: z.enum(["inscrito", "avaliacao", "selecionado", "desistente", "ativo", "afastado", "inativo"]),
  circulo: z.enum(circulos).nullable(),
  negativas: z.array(z.enum(["coordenacao", "geral"])).max(2).default([]),
  atuacoes: z.array(z.object({
    ano, funcao: z.enum(["servico", "coordenacao", "geral", "dirigente"]), equipe: texto,
  })).max(100),
});
export const edicaoSchema = z.object({ ano, numero: z.number().int().min(1).max(999) });
export const ehParticipante = (situacao: string) => ["ativo","afastado","inativo"].includes(situacao);

export type Cadastro = z.infer<typeof cadastroSchema>;
export type Ficha = z.infer<typeof fichaSchema>;
export type Atuacao = Cadastro["atuacoes"][number];
export type Cor = typeof circulos[number];
export type Lideranca = Pick<Grupo, "cor" | "papel"> & { nome: string };
export type Edicao = { ano: number; numero: number; aberta: number; liderancas?: Lideranca[] };
export type Resumo = Pick<Cadastro, "perfil" | "nome" | "chamado" | "ano" | "situacao" | "circulo" | "comunidade"> & {
  id: string; versao?: string; engajado: number; comCodigo: number; finalTelefone: string;
};
export type Detalhe = Cadastro & {
  id: string; inscricoes: { ano: number; situacao: keyof typeof rotulos }[];
};
export type Evento = Encontrao & { mes: number; token: string | null; limite: number | null; aberta: number; iniciado: number };
export type Esperado = {
  eventoId: number; id: string; nome: string; chamado: string; ano: number;
  circulo: Cor | null; registrado: number | null; origem: "recepcao" | "qr" | null;
};
export const circuloSchema = z.object({
  ano, cor: z.enum(circulos), responsavel: z.string().trim().min(1).max(64),
  papel: z.enum(["coordenador", "lider"]),
});
export type Grupo = z.infer<typeof circuloSchema>;
export const nomePapel = { coordenador: "Coordenador", lider: "Líder" };

export type Painel = {
  grupos: Grupo[]; servicos: (Atuacao & { jovem: string })[];
  gestao: number; edicoes: Edicao[]; jovens: Resumo[]; eventos: Evento[]; frequencia: Esperado[];
};
export type Cartao = {
  chamado: string; circulo: Cor | null; numero: number; ano: number; registrado: number | null;
};
export type Entrada = { data: string; aberta: number; cartao: Cartao | null };
