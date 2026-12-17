import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Las pruebas corren con una zona horaria distinta a la de CDMX para demostrar que el resultado
// no depende de la zona del dispositivo (principio II).
process.env.TZ = "Europe/Madrid";

// Variables locales (.env). Las pruebas SIEMPRE usan la base de pruebas: DATABASE_URL se
// reemplaza por DATABASE_URL_TEST para que nunca toquen la base de desarrollo.
if (existsSync(".env")) {
  process.loadEnvFile(".env");
}
process.env.DATABASE_URL_DESARROLLO = process.env.DATABASE_URL;
const baseDePruebas = process.env.DATABASE_URL_TEST ?? "";

const alias = {
  "@": fileURLToPath(new URL("./", import.meta.url)),
  // Fuera de Next.js, "server-only" lanzaría error al importarse; en pruebas es un módulo vacío.
  "server-only": fileURLToPath(new URL("./node_modules/server-only/empty.js", import.meta.url)),
};

const env = { TZ: "Europe/Madrid", NODE_ENV: "test" as const, DATABASE_URL: baseDePruebas };

export default defineConfig({
  resolve: { alias },
  test: {
    // Mientras no existan pruebas de alguna carpeta, `npm run test` no debe fallar.
    passWithNoTests: true,
    projects: [
      {
        resolve: { alias },
        test: {
          name: "unit",
          include: ["tests/unit/**/*.test.ts"],
          environment: "node",
          env,
        },
      },
      {
        resolve: { alias },
        test: {
          name: "integracion",
          include: ["tests/integracion/**/*.test.ts"],
          environment: "node",
          env,
          // Aplica las migraciones a la base de pruebas antes de correr.
          globalSetup: ["tests/integracion/preparar-base.ts"],
          // Comparten la base de pruebas: un archivo a la vez.
          fileParallelism: false,
          testTimeout: 30_000,
          hookTimeout: 60_000,
        },
      },
    ],
  },
});
