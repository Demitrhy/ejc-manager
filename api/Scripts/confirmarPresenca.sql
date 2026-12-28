INSERT INTO presencas (evento_id, jovem_id, origem)
SELECT c.evento_id, p.jovem_id, ?2
FROM chamadas c JOIN esperados p ON p.evento_id=c.evento_id
JOIN jovens j ON j.id=p.jovem_id JOIN encontroes e ON e.id=c.evento_id
WHERE c.token=?1 AND c.encerramento IS NULL AND unixepoch() BETWEEN c.abertura AND c.limite-1
AND e.situacao!='cancelado' AND j.vinculo='ativo'
AND ((?2='qr' AND j.codigo_hash=?3) OR (?2='recepcao' AND j.id=?3))
ON CONFLICT (evento_id, jovem_id) DO NOTHING;
