INSERT INTO chamadas (evento_id, token, abertura, limite)
SELECT id, ?2, unixepoch(), unixepoch() + ?3 FROM encontroes
WHERE id=?1 AND situacao!='cancelado'
ON CONFLICT (evento_id) DO UPDATE SET token=excluded.token, abertura=excluded.abertura,
    limite=excluded.limite, encerramento=NULL
WHERE chamadas.encerramento IS NOT NULL OR chamadas.limite<=unixepoch();
