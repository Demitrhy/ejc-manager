import type { Cadastro, Detalhe, Edicao, Evento, Esperado, Grupo, Painel, Resumo } from "../../shared/gestao";
import { avatares, circulos, ehParticipante } from "../../shared/gestao";
import type { Calendario } from "../../shared/calendario";
import { ErroAPI } from "../gestao/api";

const nomes = [
  "Ana Júlia", "Gabriel", "Mariana", "Felipe", "Cecília", "João Pedro", "Luísa",
  "André", "Rafael", "Camila", "Júlia", "Samuel", "Helena", "Lucas",
];
const sobrenomes = ["Alves Lima", "Reis Costa", "Sousa Melo", "Lopes Gomes", "Moraes Rocha"];
const comunidades = ["Matriz", "São José", "Santa Rita", "São Francisco", "Nossa Senhora de Fátima"];
const pastorais = ["Juventude", "Catequese", "Música", "Liturgia", "Comunicação"];
const datas = ["01-31","02-28","03-28","04-25","05-30","06-27","07-25","08-29","09-26","10-31","11-28","12-26"];
const edicoes: Edicao[] = [2027, 2026, 2025, 2024, 2023, 2022].map((ano) =>
  ({ ano, numero: ano - 2016, aberta: Number(ano === 2027) }));
const lista: Detalhe[] = [];
const grupos: Grupo[] = [];
const codigos = new Map<string, string>();
const eventos: Evento[] = [];
const frequencia: Esperado[] = [];
const base = Math.floor(new Date(2027, 0, 31, 18, 45).getTime() / 1000);
const agora = () => Math.floor(Date.now() / 1000);
export const codigoExemplo = "EJC2AZUL2727";
export const exemploCep = { cep: "60000000", bairro: "Centro", cidade: "Fortaleza", uf: "CE", rua: "Rua de Exemplo" };

function modelo(i: number): Detalhe {
  const chamado = nomes[i % nomes.length]!;
  const inscrito = i >= 56;
  const ano = inscrito ? 2027 : i === 0 ? 2026 : 2026 - (i % 5);
  const situacao = inscrito ? (["inscrito","avaliacao","selecionado"] as const)[i%3]! : "ativo";
  const circulo = inscrito ? null : circulos.find((_,n) => i < [10,22,33,45,56][n]!)!;
  return {
    perfil: avatares[i % avatares.length],
    id: String(i+1), versao: crypto.randomUUID(), chamado, nome: chamado + " " + sobrenomes[(Math.floor(i / nomes.length) + i * 2) % sobrenomes.length],
    sexo: "N", nascimento: "200" + (i%6) + "-08-18", telefone: "8590000" + String(i+1).padStart(4,"0"),
    comunidade: comunidades[(i * 3 + Math.floor(i/5)) % comunidades.length]!,
    pastorais: (i * 5 % 56) < 32 ? [pastorais[i%5]!] : [],
    endereco: { ...exemploCep, numero: String(i+1), complemento: "" }, ano, circulo, situacao,
    atuacoes: i < 56 && ano < 2026 ? [
      { ano: ano+1, funcao: "servico", equipe:"Acolhida" },
      { ano: 2027, funcao: "coordenacao", equipe:"Música" },
    ] : [],
    inscricoes: [{ ano, situacao: inscrito ? situacao : "participou" }], negativas: [],
  };
}

function criarAgenda(ano: number) {
  if (eventos.some((evento) => evento.data.startsWith(String(ano)))) return;
  for (let mes=1; mes<=12; mes++) {
    const fim = new Date(Date.UTC(ano, mes, 0));
    fim.setUTCDate(fim.getUTCDate() - fim.getUTCDay());
    const data = ano === 2027 ? "2027-" + datas[mes-1]! : fim.toISOString().slice(0,10);
    const aberto = ano === 2027 && mes === 1;
    eventos.push({
      id: eventos.length+1, data, mes, local: aberto ? "Salão paroquial" : null, horario: aberto ? "18:30" : null,
      situacao: aberto ? "confirmado" : "previsto", token: aberto ? crypto.randomUUID() : null,
      limite: aberto ? agora()+14400 : null, aberta: Number(aberto), iniciado: Number(aberto),
    });
  }
}

function montar(evento: Evento) {
  if (frequencia.some((p) => p.eventoId === evento.id)) return;
  for (const j of lista) {
    if (j.situacao !== "ativo" || j.ano > Number(evento.data.slice(0,4))) continue;
    frequencia.push({ eventoId: evento.id, id:j.id, nome:j.nome, chamado:j.chamado,
      circulo:j.circulo, ano:j.ano, registrado:null, origem:null });
  }
}

let pessoa: Detalhe | undefined;

export function reiniciar() {
  pessoa = undefined;
  grupos.splice(0);
  lista.splice(0);
  eventos.splice(0);
  frequencia.splice(0);
  edicoes.splice(0);
  codigos.clear();
  for (let i=0; i<6; i++) edicoes.push({ ano: 2027-i, numero: 11-i, aberta: i === 0 ? 1 : 0 });
  criarAgenda(2027);
  criarAgenda(2026);
  for (let i=0; i<70; i++) {
    const jovem = modelo(i);
    lista.push(jovem);
    if (i < 56) codigos.set(jovem.id, i === 10 ? codigoExemplo : "EJCJOVEM" + "23456789"[Math.floor(i / 8)] + "23456789"[i % 8] + "22");
  }
  for (const ed of edicoes) {
    for (const cor of circulos) {
      const lider = ed.ano === 2027
        ? lista.find((j) => j.situacao === "ativo" && j.circulo === cor)
        : lista.find((j) => j.ano === ed.ano && j.circulo === cor);
      if (lider) grupos.push({ ano: ed.ano, cor, responsavel: lider.id, papel: "lider" });
      if (ed.ano === 2027 && cor === circulos[0]) {
        const outro = lista.find((j) => j.situacao === "ativo" && j.circulo === cor && j.id !== lider?.id);
        if (outro) grupos.push({ ano: ed.ano, cor, responsavel: outro.id, papel: "coordenador" });
      }
    }
  }
  // Intercala círculos e inscrições no início da lista de cadastros recentes.
  const ordem = [0, 57, 18, 27, 40];
  const recentes = ordem.map((i) => lista[i]!);
  lista.splice(0, lista.length, ...recentes, ...lista.filter((j) => !recentes.includes(j)));
  montar(eventos[0]!);
  const faltam = [1,7,10,15,23,26,31,37,47,51,54];
  frequencia.forEach((p) => {
    const i = Number(p.id) - 1;
    if (faltam.includes(i)) return;
    p.registrado = base - ((i * 5) % 56) * 16;
    p.origem = i%8 === 0 ? "recepcao" : "qr";
  });

  // As doze chamadas encerradas do ano anterior alimentam a frequência anual.
  for (const evento of eventos.filter((e) => e.data.startsWith("2026-"))) {
    evento.iniciado = 1;
    evento.situacao = "confirmado";
    evento.local = "Salão paroquial";
    evento.horario = "18:30";
    montar(evento);
    const inicio = new Date(evento.data + "T18:30:00").getTime() / 1000;
    for (const chamada of frequencia) {
      if (chamada.eventoId !== evento.id) continue;
      const indice = Number(chamada.id);
      if ((indice * 7 + evento.mes * 3) % 19 < 3 + evento.mes % 4) continue;
      chamada.registrado = inicio + indice * 14;
      chamada.origem = "recepcao";
    }
  }
}
reiniciar();

export const calendario: Calendario = { ano:2027, encontroes:eventos.slice(0,12) };
export function painelExemplo(ano = 2027): Painel {
  const doAno = eventos.filter((e) => e.data.startsWith(ano + "-"));
  for (const e of doAno) {
    if (e.limite && e.limite <= agora()) { e.aberta = 0; e.token = null; }
  }
  const jovens = lista.map((j): Resumo => ({
    ...j, engajado: Number(j.pastorais.length > 0), comCodigo: Number(codigos.has(j.id)), finalTelefone: j.telefone.slice(-4),
  }));
  return { gestao: 2027, jovens, edicoes, grupos, eventos: doAno,
    servicos: lista.flatMap((j) => j.atuacoes.map((a) => ({ ...a, jovem:j.id }))),
    frequencia: frequencia.filter((p) => doAno.some((e) => e.id === p.eventoId)) };
}

export function modeloInscricao() {
  const jovem = modelo(70);
  return { ...jovem, perfil: null, nome:"Isabela Reis da Silva", chamado:"Isa", sexo:"F" as const,
    pastorais:["Juventude"], situacao:"inscrito" as const, ano:edicoes.find((ed) => ed.aberta)?.ano ?? 2027 };
}

function falha(texto: string): never { throw new ErroAPI(texto, 409); }

function registrar(evento: Evento, jovem: string, origem: "qr" | "recepcao") {
  const linha = frequencia.find((j) => j.id === jovem && j.eventoId === evento.id);
  if (!linha) return falha("Jovem fora da chamada de exemplo.");
  if (!linha.registrado) {
    if (!evento.aberta || !evento.limite || evento.limite <= agora()) return falha("Frequência fechada.");
    linha.registrado = Math.max(base+60, ...frequencia.filter((p) => p.eventoId === evento.id).map((p) => p.registrado ?? 0)) + 1;
    linha.origem = origem;
  }
  return { registrado: linha.registrado };
}

// Somente o HTML de demonstração importa este módulo. Cada aba tem sua própria lista em memória.
export function simular(rota: string, envio: unknown, metodo: string) {
  const body = (envio ?? {}) as Record<string, string | number | boolean>;
  const alvo = rota.split("/")[2];
  const ano = Number(body.ano);
  if (rota.startsWith("gestao/painel")) {
    const filtro = Number(rota.split("ano=")[1]) || 2027;
    return structuredClone(painelExemplo(filtro));
  }
  if (rota === "sessao") return { acesso: metodo !== "DELETE" };
  if (rota === "gestao/circulos") {
    const grupo = envio as Grupo;
    const anterior = grupos.find((g) => g.ano === grupo.ano && g.cor === grupo.cor && g.responsavel === grupo.responsavel);
    if (metodo === "DELETE") {
      if (!anterior || anterior.papel !== grupo.papel) return falha("A liderança mudou. Confira os nomes.");
      grupos.splice(grupos.indexOf(anterior), 1);
      return { removido: true };
    }
    const lider = lista.find((j) => j.id === grupo.responsavel);
    if (!lider || !ehParticipante(lider.situacao) || lider.ano > grupo.ano ||
        (grupo.ano >= 2027 && lider.situacao !== "ativo")) return falha("Escolha um responsável da edição ou de um ano anterior.");
    if (anterior) Object.assign(anterior, grupo);
    else grupos.push(grupo);
    return grupo;
  }
  if (rota === "gestao/edicoes") {
    if (edicoes.some((e) => e.ano === ano || e.numero === Number(body.numero))) return falha("Edição ou ano já cadastrado.");
    edicoes.unshift({ ano, numero:Number(body.numero), aberta:0 });
    if (ano >= 2000) criarAgenda(ano);
    return { ano };
  }
  if (rota === "gestao/inscricoes") {
    const edicao = edicoes.find((v) => v.ano === ano);
    if (!edicao) return falha("Escolha a edição.");
    edicao.aberta = Number(body.aberta);
    return { aberta: edicao.aberta };
  }
  if (rota === "inscricoes" && metodo === "GET") {
    return edicoes.filter((e) => e.aberta).map((e) => ({
      ano: e.ano, numero: e.numero,
      liderancas: grupos.filter((g) => g.ano === e.ano).map((g) => ({
        cor: g.cor, papel: g.papel, nome: lista.find((j) => j.id === g.responsavel)?.chamado,
      })),
    }));
  }
  if (rota === "inscricoes" || rota.startsWith("gestao/jovens")) {
    const i = lista.findIndex((j) => j.id === alvo);
    const atual = lista[i];
    if (rota.endsWith("/codigo") && atual) {
      const codigo = "EJC" + crypto.randomUUID().replace(/[^a-f2-9]/g,"").toUpperCase().padEnd(9,"J").slice(0,9);
      codigos.set(atual.id,codigo);
      return { codigo };
    }
    if (metodo === "GET") return atual ? structuredClone(atual) : falha("Ficha indisponível.");
    const ficha = (rota === "inscricoes" ? { ...modeloInscricao(), ...envio as Cadastro } : envio) as Cadastro;
    const mudou = atual?.circulo !== ficha.circulo || atual?.ano !== ficha.ano ||
      (ehParticipante(ficha.situacao) && !ehParticipante(atual.situacao));
    if (mudou && ficha.circulo && !grupos.some((g) => g.ano === ficha.ano && g.cor === ficha.circulo)) {
      return falha("Cadastre o círculo e seu responsável antes de vincular o jovem.");
    }
    const repetido = lista.some((j) => j.nome === ficha.nome && j.nascimento === ficha.nascimento && j.telefone === ficha.telefone && j.id !== atual?.id);
    if (repetido) return falha("Essa ficha já consta na demonstração. Confira a lista de Jovens.");
    const id = atual?.id ?? crypto.randomUUID();
    const registro: Detalhe = { ...ficha, perfil: ficha.perfil === undefined ? atual?.perfil ?? null : ficha.perfil,
      id, versao:crypto.randomUUID(),
      inscricoes: [...(atual?.inscricoes ?? []).filter((r) => r.ano !== ano),
        { ano, situacao:ehParticipante(ficha.situacao) ? "participou" : ficha.situacao }] };
    if (atual) lista[i] = registro;
    else lista.unshift(registro);
    return { id };
  }
  if (rota === "gestao/abrir" || rota === "gestao/fechar") {
    const e = eventos.find((v) => v.id === body.id);
    if (!e) return falha("Escolha o mês.");
    e.aberta = Number(rota === "gestao/abrir");
    e.iniciado = 1;
    e.token = e.aberta ? crypto.randomUUID() : null;
    e.limite = e.aberta ? agora()+3600*Number(body.horas) : null;
    if (e.aberta) montar(e);
    return { aberta:e.aberta };
  }
  if (rota === "gestao/recepcao" || rota.startsWith("presenca")) {
    if (metodo === "DELETE") { pessoa = undefined; return { saiu:true }; }
    const e = eventos.find((e) => e.token === body.token && e.token);
    if (!e) return falha("Esta frequência está fechada. Abra outra chamada na gestão.");
    if (rota === "gestao/recepcao") return registrar(e,String(body.jovem),"recepcao");
    if (rota === "presenca/identificar") {
      const encontrada = lista.find((j) => codigos.get(j.id) === body.codigo);
      if (!encontrada) return falha("Código inválido. Use o código de exemplo.");
      pessoa = encontrada;
    }
    const item = frequencia.find((p) => p.eventoId === e.id && p.id === pessoa?.id);
    if (rota === "presenca/confirmar") return registrar(e,pessoa?.id ?? "","qr");
    const edicao = edicoes.find((d) => d.ano === item?.ano);
    return { data:e.data, aberta:e.aberta, cartao:item && pessoa && edicao ? {
      chamado:pessoa.chamado, circulo:item.circulo, numero:edicao.numero, ano:edicao.ano, registrado:item.registrado,
    } : null };
  }
  return falha("Ação indisponível na prévia.");
}

export function leitorExemplo() {
  pessoa = lista.find((j) => codigos.get(j.id) === codigoExemplo)
    ?? lista.find((j) => j.situacao === "ativo" && j.id === "11");
}
