import { expect, test } from "@playwright/test";
import { ADMIN, iniciarSesion } from "@/tests/e2e/ayudantes";

// Menú del administrador en celular y tablet (components/admin/MenuAdmin.tsx): al elegir una
// opción, la página cambia y las opciones se ocultan sin volver a pulsar "Menú".

test("menú del admin: se oculta al elegir una opción", async ({ page }, info) => {
  test.skip(info.project.name === "pc-1280", "en PC la navegación está siempre visible");
  await iniciarSesion(page, ADMIN.usuario, ADMIN.contrasena);
  const menu = page.locator("details", { hasText: "Menú" });
  const navegacion = menu.getByRole("navigation", { name: "Administración" });

  await menu.getByText("Menú").click();
  await expect(navegacion).toBeVisible();
  await navegacion.getByRole("link", { name: "Clientes" }).click();
  await expect(page).toHaveURL(/\/admin\/clientes$/);
  await expect(navegacion).toBeHidden();

  // Se vuelve a abrir y funciona igual con otra opción.
  await menu.getByText("Menú").click();
  await navegacion.getByRole("link", { name: "Invitaciones" }).click();
  await expect(page).toHaveURL(/\/admin\/invitaciones$/);
  await expect(navegacion).toBeHidden();
});
