UPDATE chamadas SET encerramento=unixepoch()
WHERE evento_id=?1 AND token=?2 AND encerramento IS NULL;
