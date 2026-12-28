INSERT INTO atuacoes (jovem_id, ano, funcao, equipe)
SELECT j.id, valor.value ->> 'ano', valor.value ->> 'funcao', valor.value ->> 'equipe'
FROM jovens j CROSS JOIN json_each(?3) valor
WHERE j.id=?1 AND j.versao=?2;
