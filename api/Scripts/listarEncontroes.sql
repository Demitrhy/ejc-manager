SELECT id, data, situacao, horario, local
FROM encontroes
WHERE ano = ?1
ORDER BY data, id;
