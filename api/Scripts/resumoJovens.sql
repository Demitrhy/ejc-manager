SELECT j.id, j.versao,
       CASE WHEN substr(j.perfil, 1, 5) = 'data:' THEN 'foto' ELSE j.perfil END AS perfil,
       j.nome, j.chamado, j.comunidade,
       substr(j.telefone, -4) AS finalTelefone, json_array_length(j.pastorais)>0 AS engajado,
       COALESCE(j.ano_ejc, i.ano) AS ano,
       CASE WHEN j.ano_ejc IS NULL THEN i.circulo ELSE j.circulo END AS circulo,
       COALESCE(j.vinculo,i.situacao) AS situacao,
       j.codigo_hash IS NOT NULL AS comCodigo
FROM jovens AS j
LEFT JOIN inscricoes AS i ON i.jovem_id = j.id AND i.ano =
    (SELECT max(ano) FROM inscricoes WHERE jovem_id = j.id)
ORDER BY j.criado_em DESC, j.rowid DESC;
