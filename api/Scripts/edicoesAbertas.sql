SELECT e.ano, e.numero, e.aberta,
       (SELECT json_group_array(json_object('cor', c.cor, 'nome', j.chamado, 'papel', c.papel))
          FROM circulos_edicao c JOIN jovens j ON j.id = c.responsavel
         WHERE c.ano = e.ano) AS liderancas
FROM edicoes e WHERE e.aberta = 1;
