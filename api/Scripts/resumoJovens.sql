SELECT j.id, j.nome, j.chamado, j.comunidade,
       substr(j.telefone, -4) AS finalTelefone, json_array_length(j.pastorais)>0 AS engajado,
       COALESCE(j.ano_ejc, i.ano) AS ano, j.circulo, COALESCE(j.vinculo,i.situacao) AS situacao,
       j.codigo_hash IS NOT NULL AS comCodigo
FROM jovens AS j
LEFT JOIN inscricoes AS i ON i.jovem_id = j.id AND i.ano =
    (SELECT max(ano) FROM inscricoes WHERE jovem_id = j.id)
ORDER BY j.criado_em DESC, j.rowid DESC;
