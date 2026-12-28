SELECT e.id, e.mes, e.data, e.horario, e.local, e.situacao, c.limite,
       c.evento_id IS NOT NULL AS iniciado,
       (c.token IS NOT NULL AND c.encerramento IS NULL AND c.limite>unixepoch()) AS aberta,
       CASE WHEN c.encerramento IS NULL AND c.limite>unixepoch() THEN c.token END AS token
FROM encontroes e LEFT JOIN chamadas c ON c.evento_id=e.id
WHERE e.ano=?1 ORDER BY e.data, e.id;
