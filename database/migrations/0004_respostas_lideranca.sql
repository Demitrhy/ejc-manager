-- Uma resposta negativa é diferente de uma pergunta que ainda não foi feita.
-- As respostas afirmativas são derivadas das atuações de cada edição.
ALTER TABLE jovens ADD COLUMN negativas TEXT NOT NULL DEFAULT '[]'
    CHECK (json_valid(negativas) AND json_type(negativas) = 'array');
