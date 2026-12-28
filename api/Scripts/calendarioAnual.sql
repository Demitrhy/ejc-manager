WITH RECURSIVE meses(mes) AS (
    VALUES (1)
    UNION ALL SELECT mes + 1 FROM meses WHERE mes < 12
)
INSERT INTO encontroes (ano, mes, data)
SELECT ?1, mes, date(printf('%04d-01-01', ?1), printf('+%d months', mes), '-7 days', 'weekday 0')
FROM meses WHERE ?1 >= 2000
ON CONFLICT (ano, mes) DO NOTHING;
