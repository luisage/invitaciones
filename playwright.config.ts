import { defineConfig, devices } from "@playwright/test";

// Recorridos E2E en los tres anchos del principio IV: celular, tablet y PC.
//
// Corren contra un servidor de producción propio (puerto 3200, build en `.next-e2e`) conectado a
// la BASE DE PRUEBAS (DATABASE_URL_TEST): nunca tocan la base de desarrollo. Antes de empezar se
// aplican las migraciones y se vacía esa base (tests/e2e/preparar-e2e.ts).
//
// Navegador: el Chromium de Playwright (`npx playwright install chromium`) o, si ya tienes Google
// Chrome, `PLAYWRIGHT_CANAL=chrome npm run test:e2e`.

process.loadEnvFile(".env");
const BASE_PRUEBAS = process.env.DATABASE_URL_TEST;
if (!BASE_PRUEBAS) throw new Error("Falta DATABASE_URL_TEST en .env: las pruebas E2E necesitan su propia base.");

const PUERTO = 3200;

export default defineConfig({
  testDir: "./tests/e2e",
  globalSetup: "./tests/e2e/preparar-e2e.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: "list",
  timeout: 90_000,
  use: {
    baseURL: `http://localhost:${PUERTO}`,
    locale: "es-MX",
    timezoneId: "America/Mexico_City",
    trace: "on-first-retry",
    channel: process.env.PLAYWRIGHT_CANAL || undefined,
  },
  projects: [
    {
      name: "celular-360",
      use: { ...devices["Desktop Chrome"], viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true },
    },
    {
      name: "tablet-768",
      use: { ...devices["Desktop Chrome"], viewport: { width: 768, height: 1024 }, hasTouch: true },
    },
    {
      name: "pc-1280",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } },
    },
  ],
  webServer: {
    command: `npx prisma migrate deploy && npx next build && npx next start -p ${PUERTO}`,
    url: `http://localhost:${PUERTO}/login`,
    timeout: 300_000,
    reuseExistingServer: false,
    env: { DATABASE_URL: BASE_PRUEBAS, NEXT_DIST_DIR: ".next-e2e" },
  },
});
