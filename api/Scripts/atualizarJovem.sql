UPDATE jovens SET identidade=?2, versao=?3, nome=?4, chamado=?5, sexo=?6,
    nascimento=?7, telefone=?8, endereco=?9, comunidade=?10, pastorais=?11,
    ano_ejc=?12, circulo=?13, vinculo=?14, negativas=?15, perfil=?16,
    codigo_hash=CASE WHEN ?14='ativo' THEN codigo_hash ELSE NULL END
WHERE id=?1 AND versao=?17 AND NOT EXISTS (
    SELECT 1 FROM jovens WHERE identidade=?2 AND id != ?1
);
