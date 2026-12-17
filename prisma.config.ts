import { existsSync } from "node:fs";
import { defineConfig, env } from "prisma/config";

// La CLI de Prisma 7 no carga .env por sí sola (research R18). En local se carga con el lector
// nativo de Node; en Vercel no hay archivo .env y las variables ya vienen del entorno.
if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
