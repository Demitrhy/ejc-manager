-- O token vincula a montagem à abertura que venceu a concorrência.
-- A reabertura mantém o círculo e a edição registrados na primeira lista.
INSERT INTO esperados (evento_id, jovem_id, ano_ejc, circulo)
SELECT e.id, j.id, j.ano_ejc, j.circulo
FROM encontroes e JOIN chamadas c ON c.evento_id=e.id CROSS JOIN jovens j
WHERE e.id=?1 AND c.token=?2 AND j.vinculo='ativo' AND j.ano_ejc<=e.ano
AND NOT EXISTS (SELECT 1 FROM esperados WHERE evento_id=e.id);
