INSERT INTO inscricoes (jovem_id, ano, situacao, circulo)
SELECT id, ?3, ?4, ?5 FROM jovens WHERE id = ?1 AND versao = ?2
ON CONFLICT (jovem_id, ano) DO UPDATE SET situacao=excluded.situacao, circulo=excluded.circulo;
