import { expect, test } from "@playwright/test";
import {
  ADMIN,
  CONTRASENA_CLIENTE,
  crearClienteConAcceso,
  crearInvitacionActiva,
  crearInvitado,
  consulta,
  esperarSinDesborde,
  iniciarSesion,
  opcionesContexto,
  sufijo,
} from "@/tests/e2e/ayudantes";

// Seguridad, privacidad y vista previa (quickstart.md §8, principios V y VIII).

test.describe("seguridad y privacidad", () => {
  test("pertenencia: otro cliente no ve el panel ajeno; el admin entra y agrega un invitado", async ({ browser, page }, info) => {
    const s = sufijo(info);
    const ana = crearClienteConAcceso(`ana.${s}`);
    crearClienteConAcceso(`beto.${s}`);
    const invitacion = crearInvitacionActiva(ana.clienteId, `ana-${s}`);

    await iniciarSesion(page, `beto.${s}`, CONTRASENA_CLIENTE);
    for (const ruta of [`/panel/${invitacion.id}`, `/panel/${invitacion.id}/invitados`]) {
      await page.goto(ruta);
      await page.waitForLoadState("networkidle");
      await expect(page.locator("body")).not.toContainText("Ana & Luis");
    }
    const exportar = await page.request.get(`/panel/${invitacion.id}/invitados/exportar.xlsx`);
    expect(exportar.status()).toBe(404);

    // Como cliente, una página de admin no muestra nada
    await page.goto("/admin/clientes");
    await page.waitForLoadState("networkidle");
    await expect(page.locator("body")).not.toContainText(`Cliente ana.${s}`);

    const ctxAdmin = await browser.newContext(opcionesContexto(info));
    const admin = await ctxAdmin.newPage();
    await iniciarSesion(admin, ADMIN.usuario, ADMIN.contrasena);
    await admin.goto(`/panel/${invitacion.id}/invitados`);
    await expect(admin.getByText("Viendo como administrador")).toBeVisible();
    await admin.getByLabel("Nombre a mostrar").fill("Agregado por admin");
    await admin.getByLabel("Pases").fill("2");
    await admin.getByRole("button", { name: "Agregar invitado" }).click();
    await expect(admin.getByText("Invitado agregado.", { exact: false })).toBeVisible();
    await esperarSinDesborde(admin);
    await ctxAdmin.close();
  });

  test("vista previa: 404 real sin sesión y con otro cliente; el dueño y el admin la ven", async ({ browser, page }, info) => {
    const s = sufijo(info);
    const ana = crearClienteConAcceso(`ana.${s}`);
    crearClienteConAcceso(`beto.${s}`);
    const invitacion = crearInvitacionActiva(ana.clienteId, `previa-${s}`);
    const ruta = `/i/${invitacion.slug}`;

    const sinSesion = await page.request.get(ruta);
    expect(sinSesion.status()).toBe(404);
    expect(await sinSesion.text()).toContain("Esta invitación no existe o fue retirada");
    expect((await page.request.get("/i/no-existe-nunca")).status()).toBe(404);

    const ctxBeto = await browser.newContext(opcionesContexto(info));
    const beto = await ctxBeto.newPage();
    await iniciarSesion(beto, `beto.${s}`, CONTRASENA_CLIENTE);
    expect((await beto.request.get(ruta)).status()).toBe(404);
    await ctxBeto.close();

    await iniciarSesion(page, `ana.${s}`, CONTRASENA_CLIENTE);
    // Estado y cabeceras con una petición directa: `page.goto` a veces devuelve `null` justo
    // después del inicio de sesión y la prueba fallaba de forma intermitente.
    const propia = await page.request.get(ruta);
    expect(propia.status()).toBe(200);
    expect(propia.headers()["x-robots-tag"]).toContain("noindex");
    await page.goto(ruta);
    await expect(page.getByText("Familia Ejemplo")).toBeVisible();
    await expect(page.locator("footer").getByRole("link", { name: "Aviso de privacidad" })).toHaveAttribute("href", "/aviso-de-privacidad");
    await esperarSinDesborde(page);

    const ctxAdmin = await browser.newContext(opcionesContexto(info));
    const admin = await ctxAdmin.newPage();
    await iniciarSesion(admin, ADMIN.usuario, ADMIN.contrasena);
    expect((await admin.request.get(ruta)).status()).toBe(200);
    await ctxAdmin.close();
  });

  test("la invitación pública no incluye teléfonos, notas ni otros invitados; links inválidos dan 404", async ({ page }, info) => {
    const s = sufijo(info);
    const ana = crearClienteConAcceso(`ana.${s}`);
    const invitacion = crearInvitacionActiva(ana.clienteId, `privada-${s}`);
    const perez = await crearInvitado(invitacion.id, "Familia Pérez", 4, { telefono: "5599887766", notas: "Nota secreta" });
    await crearInvitado(invitacion.id, "Familia Oculta", 2, { telefono: "5511223344", notas: "Otra nota" });

    const respuesta = await page.goto(`/i/${invitacion.slug}/${perez.token}`);
    expect(respuesta?.status()).toBe(200);
    const html = await page.content();
    for (const dato of ["5599887766", "5511223344", "Nota secreta", "Otra nota", "Familia Oculta", "5512345678"]) {
      expect(html, `la invitación expone «${dato}»`).not.toContain(dato);
    }
    await expect(page.locator("footer").getByRole("link", { name: "Aviso de privacidad" })).toBeVisible();
    await esperarSinDesborde(page);

    expect((await page.request.get(`/i/${invitacion.slug}/ZZZZZZZZZZZZZZZZ`)).status()).toBe(404);
    expect((await page.request.get(`/i/otro-slug-${s}/${perez.token}`)).status()).toBe(404);

    // Invitación inactiva: aviso con festejados y pie
    await consulta(`update "Invitacion" set "modoActivacion"='INACTIVA_MANUAL' where id=$1`, [invitacion.id]);
    await page.reload();
    await expect(page.getByText("Esta invitación ya no está disponible")).toBeVisible();
    await expect(page.locator("footer").getByRole("link", { name: "Aviso de privacidad" })).toBeVisible();
  });

  test("validación en el navegador: teléfono de 9 dígitos marca error sin llamar al servidor", async ({ page }, info) => {
    const s = sufijo(info);
    await iniciarSesion(page, ADMIN.usuario, ADMIN.contrasena);
    await page.goto("/admin/clientes/nuevo");
    let posts = 0;
    page.on("request", (peticion) => peticion.method() === "POST" && posts++);
    await page.getByLabel("Nombre completo").fill(`Validación ${s}`);
    await page.getByLabel("Teléfono").fill("551234567");
    await page.getByLabel("Usuario").fill(`val.${s}`);
    await page.getByLabel("Contraseña inicial").fill(CONTRASENA_CLIENTE);
    await page.getByRole("button", { name: "Crear cliente" }).click();
    await expect(page.getByText("El teléfono debe tener 10 dígitos.")).toBeVisible();
    expect(posts).toBe(0);
  });

  test("cliente desactivado: no puede iniciar sesión y ve el mensaje", async ({ page }, info) => {
    const s = sufijo(info);
    crearClienteConAcceso(`inactivo.${s}`, "Cliente inactivo", false);
    await page.goto("/login");
    await page.getByLabel("Usuario").fill(`inactivo.${s}`);
    await page.getByLabel("Contraseña").fill(CONTRASENA_CLIENTE);
    await page.getByRole("button", { name: "Iniciar sesión" }).click();
    await expect(page.getByText("Tu cuenta está desactivada. Contacta al negocio.")).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test("contacto: el 6.º envío en una hora se rechaza", async ({ page }, info) => {
    // Un solo proyecto: el límite es por IP y los tres anchos comparten la misma.
    test.skip(info.project.name !== "pc-1280", "solo en PC (límite compartido por IP)");
    await consulta(`delete from "LimiteEnvio" where clave like 'contacto:%'`);
    await page.goto("/#contacto");
    const contacto = page.locator("#contacto");
    for (let i = 1; i <= 6; i++) {
      if (i > 1) await contacto.getByRole("button", { name: "Enviar otro mensaje" }).click();
      await contacto.getByLabel("Nombre").fill(`Visitante ${i}`);
      await contacto.getByLabel("Teléfono").fill("5598765432");
      await contacto.getByLabel("Tipo de evento").selectOption("BODA");
      await contacto.getByLabel("Mensaje").fill(`Hola (${i})`);
      await contacto.getByRole("button", { name: "Enviar mensaje" }).click();
      if (i <= 5) await expect(contacto.getByText("¡Gracias! Recibimos tu mensaje", { exact: false })).toBeVisible();
    }
    await expect(contacto.getByText("Enviaste varios mensajes en poco tiempo", { exact: false }).first()).toBeVisible();
    await esperarSinDesborde(page);
  });
});
