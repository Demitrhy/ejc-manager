-- A referência (ano, mês) identifica o Encontrão mesmo após uma remarcação.
-- O primeiro domingo a partir de sete dias antes do mês seguinte fecha o mês.
WITH RECURSIVE meses(mes) AS (
    VALUES (1)
    UNION ALL SELECT mes + 1 FROM meses WHERE mes < 12
)
INSERT INTO encontroes (ano, mes, data)
SELECT 2027, mes, date('2027-01-01', printf('+%d months', mes), '-7 days', 'weekday 0')
FROM meses
WHERE true
ON CONFLICT (ano, mes) DO NOTHING;
