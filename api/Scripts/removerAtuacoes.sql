DELETE FROM atuacoes WHERE jovem_id=?1 AND EXISTS
    (SELECT 1 FROM jovens WHERE id = ?1 AND versao = ?2);
