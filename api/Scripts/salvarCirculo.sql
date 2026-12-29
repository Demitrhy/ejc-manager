INSERT INTO circulos_edicao (ano, cor, responsavel, papel)
SELECT e.ano, ?2, j.id, ?4
FROM edicoes e JOIN jovens j ON j.id = ?3
WHERE e.ano = ?1 AND j.ano_ejc <= e.ano
  AND (j.vinculo = 'ativo' OR e.ano < ?5)
ON CONFLICT (ano, cor, responsavel) DO UPDATE SET papel = excluded.papel;
