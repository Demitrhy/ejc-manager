SELECT p.evento_id AS eventoId, j.id, j.nome, j.chamado, p.ano_ejc AS ano, p.circulo,
       f.registrado_em AS registrado, f.origem
FROM esperados p JOIN encontroes e ON e.id=p.evento_id
JOIN jovens j ON j.id=p.jovem_id
LEFT JOIN presencas f ON f.evento_id=p.evento_id AND f.jovem_id=p.jovem_id
WHERE e.ano=?1 ORDER BY p.evento_id, j.nome;
