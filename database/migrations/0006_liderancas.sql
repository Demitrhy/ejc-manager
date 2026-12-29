-- Aplicar após 0005, antes de publicar a API de múltiplos líderes.
-- As cores de origem dos participantes continuam em jovens.
DROP TRIGGER conferir_circulo_novo;
DROP TRIGGER conferir_mudanca_circulo;

CREATE TABLE novas_liderancas (
    ano INTEGER NOT NULL REFERENCES edicoes(ano),
    cor TEXT NOT NULL CHECK (cor IN ('Amarelo','Azul','Laranja','Verde','Vermelho')),
    responsavel TEXT NOT NULL REFERENCES jovens(id),
    papel TEXT NOT NULL CHECK (papel IN ('coordenador','lider')),
    PRIMARY KEY (ano, cor, responsavel)
) STRICT;
INSERT INTO novas_liderancas (ano, cor, responsavel, papel)
SELECT ano, cor, responsavel, papel FROM circulos_edicao;
DROP TABLE circulos_edicao;
ALTER TABLE novas_liderancas RENAME TO circulos_edicao;

CREATE TRIGGER conferir_circulo_novo BEFORE INSERT ON jovens
WHEN NEW.circulo IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM circulos_edicao WHERE ano = NEW.ano_ejc AND cor = NEW.circulo
)
BEGIN
    SELECT RAISE(ABORT, 'Círculo sem responsável');
END;

CREATE TRIGGER conferir_mudanca_circulo BEFORE UPDATE OF circulo, ano_ejc ON jovens
WHEN NEW.circulo IS NOT NULL AND (NEW.circulo IS NOT OLD.circulo OR NEW.ano_ejc IS NOT OLD.ano_ejc)
AND NOT EXISTS (SELECT 1 FROM circulos_edicao WHERE ano = NEW.ano_ejc AND cor = NEW.circulo)
BEGIN
    SELECT RAISE(ABORT, 'Círculo sem responsável');
END;

-- A escolha do candidato é mantida na inscrição até a confirmação de participação.
ALTER TABLE inscricoes ADD COLUMN circulo TEXT CHECK (circulo IN ('Amarelo','Azul','Laranja','Verde','Vermelho'));

CREATE TRIGGER conferir_circulo_inscricao BEFORE INSERT ON inscricoes
WHEN NEW.circulo IS NOT NULL
AND NOT EXISTS (SELECT 1 FROM circulos_edicao WHERE ano = NEW.ano AND cor = NEW.circulo)
AND NOT EXISTS (
    SELECT 1 FROM inscricoes
    WHERE jovem_id = NEW.jovem_id AND ano = NEW.ano AND circulo = NEW.circulo
)
BEGIN
    SELECT RAISE(ABORT, 'Círculo sem responsável');
END;
