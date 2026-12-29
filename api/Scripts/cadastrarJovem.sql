INSERT INTO jovens (
    id, identidade, versao, nome, chamado, sexo, nascimento, telefone, endereco,
    comunidade, pastorais, ano_ejc, circulo, vinculo, negativas, perfil
) VALUES (
    ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16
) ON CONFLICT (identidade) DO NOTHING;
