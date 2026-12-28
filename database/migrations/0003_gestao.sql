CREATE TABLE edicoes (
    ano INTEGER PRIMARY KEY CHECK (ano BETWEEN 1950 AND 2100),
    numero INTEGER NOT NULL UNIQUE CHECK (numero > 0),
    aberta INTEGER NOT NULL DEFAULT 0 CHECK (aberta IN (0, 1))
) STRICT;
CREATE UNIQUE INDEX uma_edicao_aberta ON edicoes(aberta) WHERE aberta = 1;

-- Referência do 10º EJC em 2026. As inscrições começam fechadas.
INSERT INTO edicoes (ano, numero) VALUES (2026, 10), (2027, 11);

CREATE TABLE jovens (
    id TEXT PRIMARY KEY,
    identidade TEXT NOT NULL UNIQUE,
    nome TEXT NOT NULL,
    chamado TEXT NOT NULL,
    sexo TEXT NOT NULL CHECK (sexo IN ('F', 'M', 'N')),
    nascimento TEXT NOT NULL CHECK (length(nascimento) = 10 AND date(nascimento, '+0 days') IS nascimento),
    telefone TEXT NOT NULL,
    endereco TEXT NOT NULL CHECK (json_valid(endereco)),
    comunidade TEXT NOT NULL,
    pastorais TEXT NOT NULL CHECK (json_valid(pastorais) AND json_type(pastorais) = 'array'),
    ano_ejc INTEGER REFERENCES edicoes(ano),
    circulo TEXT CHECK (circulo IN ('Amarelo', 'Azul', 'Laranja', 'Verde', 'Vermelho')),
    vinculo TEXT CHECK (vinculo IN ('ativo', 'afastado', 'inativo')),
    codigo_hash TEXT UNIQUE,
    versao TEXT NOT NULL,
    criado_em INTEGER NOT NULL DEFAULT (unixepoch()),
    CHECK ((ano_ejc IS NULL AND circulo IS NULL AND vinculo IS NULL)
        OR (ano_ejc IS NOT NULL AND vinculo IS NOT NULL))
) STRICT;
CREATE INDEX jovens_vinculo ON jovens(vinculo, ano_ejc);

CREATE TABLE inscricoes (
    jovem_id TEXT NOT NULL REFERENCES jovens(id),
    ano INTEGER NOT NULL REFERENCES edicoes(ano),
    situacao TEXT NOT NULL CHECK (situacao IN ('inscrito','avaliacao','selecionado','desistente','participou')),
    criado_em INTEGER NOT NULL DEFAULT (unixepoch()),
    PRIMARY KEY(jovem_id, ano)
) STRICT;
CREATE INDEX inscricoes_edicao ON inscricoes(ano, situacao);

CREATE TABLE atuacoes (
    id INTEGER PRIMARY KEY,
    jovem_id TEXT NOT NULL REFERENCES jovens(id),
    ano INTEGER NOT NULL REFERENCES edicoes(ano),
    funcao TEXT NOT NULL CHECK (funcao IN ('servico','coordenacao','geral','dirigente')),
    equipe TEXT NOT NULL,
    CHECK ((funcao = 'geral' AND equipe = '') OR (funcao != 'geral' AND length(trim(equipe)) > 0)),
    UNIQUE (jovem_id, ano, funcao, equipe)
) STRICT;

CREATE TRIGGER validar_ano_servico BEFORE INSERT ON atuacoes
WHEN NOT EXISTS (SELECT 1 FROM jovens WHERE id = NEW.jovem_id AND ano_ejc < NEW.ano)
BEGIN
    SELECT RAISE(ABORT, 'Ano de atuação inválido');
END;

CREATE TABLE chamadas (
    evento_id INTEGER PRIMARY KEY REFERENCES encontroes(id),
    token TEXT NOT NULL UNIQUE,
    abertura INTEGER NOT NULL,
    limite INTEGER NOT NULL CHECK (limite > abertura),
    encerramento INTEGER
) STRICT;

CREATE TABLE esperados (
    evento_id INTEGER NOT NULL REFERENCES chamadas(evento_id),
    jovem_id TEXT NOT NULL REFERENCES jovens(id),
    ano_ejc INTEGER NOT NULL REFERENCES edicoes(ano),
    circulo TEXT,
    PRIMARY KEY(evento_id, jovem_id)
) STRICT;

CREATE TABLE presencas (
    evento_id INTEGER NOT NULL,
    jovem_id TEXT NOT NULL,
    registrado_em INTEGER NOT NULL DEFAULT (unixepoch()),
    origem TEXT NOT NULL CHECK (origem IN ('qr', 'recepcao')),
    PRIMARY KEY(evento_id, jovem_id),
    FOREIGN KEY(evento_id, jovem_id) REFERENCES esperados(evento_id, jovem_id)
) STRICT;
