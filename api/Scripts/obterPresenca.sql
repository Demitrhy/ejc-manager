SELECT f.registrado_em AS registrado FROM presencas f
JOIN chamadas c ON c.evento_id=f.evento_id JOIN jovens j ON j.id=f.jovem_id
WHERE c.token=?1 AND ((?2='qr' AND j.codigo_hash=?3) OR (?2='recepcao' AND j.id=?3));
