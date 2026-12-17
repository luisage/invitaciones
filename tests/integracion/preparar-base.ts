import { execSync } from "node:child_process";

// globalSetup de las pruebas de integración: aplica las migraciones a la base de pruebas
// (DATABASE_URL_TEST). Nunca corre contra la base de desarrollo.
export default function prepararBase() {
  const url = process.env.DATABASE_URL_TEST;
  if (!url) {
    throw new Error("Falta DATABASE_URL_TEST en .env: las pruebas de integración necesitan su propia base.");
  }
  if (url === process.env.DATABASE_URL_DESARROLLO) {
    throw new Error("DATABASE_URL_TEST no puede ser la misma base que la de desarrollo.");
  }
  execSync("npx prisma migrate deploy", {
    stdio: "pipe",
    env: { ...process.env, DATABASE_URL: url },
  });
}
