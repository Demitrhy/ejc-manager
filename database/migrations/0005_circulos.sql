-- Aplicar após 0004. Fichas antigas conservam a cor até a conferência pela equipe.
CREATE TABLE circulos_edicao (
    ano INTEGER NOT NULL REFERENCES edicoes(ano),
    cor TEXT NOT NULL CHECK (cor IN ('Amarelo','Azul','Laranja','Verde','Vermelho')),
    responsavel TEXT NOT NULL REFERENCES jovens(id),
    papel TEXT NOT NULL CHECK (papel IN ('coordenador','lider')),
    PRIMARY KEY (ano, cor)
) STRICT;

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
