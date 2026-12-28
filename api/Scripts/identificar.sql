SELECT j.chamado, p.circulo, d.numero, p.ano_ejc AS ano, f.registrado_em AS registrado
FROM chamadas c JOIN esperados p ON p.evento_id=c.evento_id
JOIN jovens j ON j.id=p.jovem_id JOIN edicoes d ON d.ano=p.ano_ejc
LEFT JOIN presencas f ON f.evento_id=p.evento_id AND f.jovem_id=j.id
WHERE c.token=?1 AND j.codigo_hash=?2 AND j.vinculo='ativo';
