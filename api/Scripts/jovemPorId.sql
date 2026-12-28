SELECT j.id, j.versao, j.negativas, j.nome, j.chamado, j.sexo, j.nascimento, j.telefone, j.comunidade,
       j.endereco, j.pastorais, j.circulo, j.ano_ejc AS ano, j.vinculo AS situacao,
       (SELECT json_group_array(json_object('ano', ano, 'funcao', funcao, 'equipe', equipe))
           FROM atuacoes WHERE jovem_id = j.id) AS atuacoes,
       (SELECT json_group_array(json_object('ano', ano, 'situacao', situacao) ORDER BY ano DESC)
           FROM inscricoes WHERE jovem_id = j.id) AS inscricoes
FROM jovens j WHERE id = ?1;
