INSERT INTO inscricoes (jovem_id, ano, situacao)
SELECT id, ?3, ?4 FROM jovens WHERE id = ?1 AND versao = ?2
ON CONFLICT (jovem_id, ano) DO UPDATE SET situacao=excluded.situacao;
