-- Aplicar depois de 0006 e antes da API que grava fotos e avatares.
-- A equipe pode manter as fichas antigas com as iniciais (NULL).
ALTER TABLE jovens ADD COLUMN perfil TEXT CHECK (length(perfil) <= 87407);
