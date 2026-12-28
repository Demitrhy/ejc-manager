SELECT e.data, (c.encerramento IS NULL AND c.limite>unixepoch() AND e.situacao!='cancelado') AS aberta
FROM chamadas c JOIN encontroes e ON e.id=c.evento_id WHERE c.token=?1;
