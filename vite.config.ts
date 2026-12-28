import { cloudflare } from "@cloudflare/vite-plugin";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  server: {
    fs: {
      deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "**/.dev.vars*", "**/.wrangler/**", "**/*.{sqlite,sqlite3,db}*"],
    },
  },
  plugins: [react(), cloudflare({ viteEnvironment: { name: "worker" } })],
});
