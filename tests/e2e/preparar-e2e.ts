import { ADMIN, datos } from "@/tests/e2e/ayudantes";

// globalSetup de Playwright: vacía la BASE DE PRUEBAS (el servidor ya aplicó las migraciones) y
// crea el administrador de las pruebas y los ajustes con un precio base de $1,500.00.

export default function prepararE2e() {
  datos("preparar", ADMIN.usuario, ADMIN.contrasena);
}
