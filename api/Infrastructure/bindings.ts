export type Ambiente = {
  Bindings: {
    DB: D1Database;
    EJC_ADMIN_SECRET?: string;
    ANO_GESTAO: string;
    LIMITE: RateLimit;
    CHEGADAS: RateLimit;
  };
};
