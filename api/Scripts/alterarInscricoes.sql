UPDATE edicoes SET aberta=?2 WHERE ano=?1 AND
   (?2=0 OR NOT EXISTS(SELECT 1 FROM edicoes WHERE aberta=1 AND ano!=?1));
