import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";

try {
  writeFileSync(".dev.vars", "EJC_ADMIN_SECRET=" + randomBytes(24).toString("base64url") + "\n", {
    flag: "wx", mode: 0o600,
  });
  console.info("Acesso local criado. Abra .dev.vars na raiz do projeto para consultar a chave da equipe.");
} catch (erro) {
  if (erro.code !== "EEXIST") throw erro;
}
