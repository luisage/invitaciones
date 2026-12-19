import ExcelJS from "exceljs";
import { expect, test } from "@playwright/test";
import {
  ADMIN,
  CONTRASENA_CLIENTE,
  consulta,
  crearInvitado,
  dia,
  esperarSinDesborde,
  iniciarSesion,
  opcionesContexto,
  sufijo,
} from "@/tests/e2e/ayudantes";

// Flujo P1 completo (quickstart.md §1, SC-001, SC-002) en los tres anchos (principio IV): el admin
// crea el cliente y la invitación, registra un pago; el cliente agrega e invita; el invitado abre
// su link y confirma; el cliente ve el resumen y exporta. En cada pantalla: sin desborde.
// Las fechas son relativas a hoy para que la prueba no caduque.

test("flujo P1: de la alta del cliente a la confirmación y el resumen", async ({ browser, page }, info) => {
  const s = sufijo(info);
  const usuarioAna = `ana.${s}`;
  const festejados = `Ana & Luis ${s}`;
  const evento = dia(30);
  let posts = 0;
  page.on("request", (peticion) => peticion.method() === "POST" && posts++);

  // 1. Admin entra → /admin
  await iniciarSesion(page, ADMIN.usuario, ADMIN.contrasena);
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("heading", { name: "Reportes" })).toBeVisible();
  await esperarSinDesborde(page);

  // 2. Alta de cliente; usuario repetido; contraseña de 7 caracteres rechazada en el navegador
  await page.goto("/admin/clientes/nuevo");
  const altaCliente = async (usuario: string, contrasena: string) => {
    await page.getByLabel("Nombre completo").fill(`Ana Prueba ${s}`);
    await page.getByLabel("Teléfono").fill("5512345678");
    await page.getByLabel("Usuario").fill(usuario);
    await page.getByLabel("Contraseña inicial").fill(contrasena);
    await page.getByRole("button", { name: "Crear cliente" }).click();
  };
  posts = 0;
  await altaCliente(usuarioAna, "1234567");
  await expect(page.getByText("La contraseña debe tener al menos 8 caracteres.")).toBeVisible();
  expect(posts).toBe(0);
  await altaCliente(usuarioAna, CONTRASENA_CLIENTE);
  await expect(page.getByText("Cliente creado.")).toBeVisible();
  await esperarSinDesborde(page);
  const clienteId = page.url().split("/").pop()!.split("?")[0];
  await page.goto("/admin/clientes/nuevo");
  await altaCliente(usuarioAna, CONTRASENA_CLIENTE);
  await expect(page.getByText("Ese usuario ya existe").first()).toBeVisible();

  // 3. Invitación: reglas de fechas (RN-04) en el navegador
  await page.goto(`/admin/invitaciones/nueva?cliente=${clienteId}`);
  await page.getByLabel("Nombre(s) de los festejados").fill(festejados);
  await page.getByLabel("Fecha y hora del evento (fiesta)").fill(`${evento}T13:00`);
  await expect(page.getByLabel("Fecha de venta")).toHaveValue(dia(0));
  await page.getByLabel("Lugar").first().fill("Hacienda Los Olivos");
  await page.getByLabel("Dirección").first().fill("Carretera km 5");
  await page.getByLabel("Link de Google Maps").first().fill("https://maps.app.goo.gl/ejemplo");
  const crear = () => page.getByRole("button", { name: "Crear invitación" }).click();
  posts = 0;
  await page.getByLabel("Fecha límite de confirmación").fill(evento);
  await crear();
  await expect(page.getByText("La fecha límite debe ser anterior al día del evento", { exact: false })).toBeVisible();
  await page.getByLabel("Fecha límite de confirmación").fill(dia(-1));
  await crear();
  await expect(page.getByText("La fecha límite no puede estar en el pasado.")).toBeVisible();
  await page.getByLabel("Fecha límite de confirmación").fill(dia(0));
  await page.getByLabel("Fecha y hora del evento (fiesta)").fill(`${dia(0)}T23:00`);
  await crear();
  await expect(page.getByText("El evento debe ser a partir de mañana.")).toBeVisible();
  expect(posts).toBe(0);
  await page.getByLabel("Fecha y hora del evento (fiesta)").fill(`${evento}T13:00`);
  await page.getByLabel("Fecha límite de confirmación").fill(dia(20));
  await crear();
  await expect(page.getByText("Invitación creada.")).toBeVisible();
  const invitacionId = page.url().split("?")[0].split("/").pop()!;
  await page.goto(`/admin/invitaciones/${invitacionId}`);
  await expect(page.getByRole("button", { name: /Eliminar invitación/ })).toHaveCount(0);
  await esperarSinDesborde(page);
  const [{ slug }] = await consulta<{ slug: string }>(`select slug from "Invitacion" where id=$1`, [invitacionId]);

  // Vista previa
  await page.goto(`/i/${slug}`);
  await expect(page.getByText("Familia Ejemplo")).toBeVisible();
  await expect(page.locator("#confirmacion fieldset[disabled]")).toHaveCount(1);
  await esperarSinDesborde(page);

  // 5. Venta: precio base; pago que excede pide confirmación; pago normal recalcula el saldo
  await page.goto(`/admin/invitaciones/${invitacionId}/venta`);
  const resumenVenta = page.locator("dl").first();
  await expect(resumenVenta).toContainText("$1,500.00");
  await page.getByLabel("Monto (MXN)").fill("2000");
  await page.getByRole("button", { name: "Registrar pago" }).click();
  const aviso = page.getByRole("dialog", { name: "Lo pagado supera el total" });
  await expect(aviso).toBeVisible();
  await aviso.getByRole("button", { name: "Cancelar" }).click();
  await page.getByLabel("Monto (MXN)").fill("500");
  await page.getByRole("button", { name: "Registrar pago" }).click();
  await expect(page.getByText("Pago registrado.")).toBeVisible();
  await expect(resumenVenta).toContainText("Saldo pendiente$1,000.00");
  await esperarSinDesborde(page);

  // 6–7. Cliente: agrega a Familia Pérez y copia su link
  const ctxAna = await browser.newContext(opcionesContexto(info, { permissions: ["clipboard-read", "clipboard-write"] }));
  const ana = await ctxAna.newPage();
  await iniciarSesion(ana, usuarioAna, CONTRASENA_CLIENTE);
  await expect(ana).toHaveURL(new RegExp(`/panel/${invitacionId}$`));
  await ana.goto(`/panel/${invitacionId}/invitados`);
  await ana.getByLabel("Nombre a mostrar").fill("Familia Pérez");
  await ana.getByLabel("Pases").fill("4");
  await ana.getByRole("button", { name: "Agregar invitado" }).click();
  await expect(ana.getByText("Invitado agregado.", { exact: false })).toBeVisible();
  // La leyenda muestra solo el número; el límite de 300 ya no se muestra (HU-20).
  await expect(ana.getByText("Pases asignados: 4", { exact: true })).toBeVisible();
  await expect(ana.locator("main").last()).not.toContainText("/ 300");
  await ana.getByRole("button", { name: "Copiar link" }).click();
  await expect(ana.getByText("Link de Familia Pérez copiado.")).toBeVisible();
  const envios = async () => (await consulta<{ n: number }>(`select "numeroEnvios" n from "Invitado" where "invitacionId"=$1 and nombre=$2`, [invitacionId, "Familia Pérez"]))[0]?.n;
  await expect.poll(envios).toBe(1);
  await esperarSinDesborde(ana);
  const [perez] = await consulta<{ id: string; token: string }>(`select id, token from "Invitado" where "invitacionId"=$1 and nombre=$2`, [invitacionId, "Familia Pérez"]);

  // 8–9. Invitado: sobre, saludo y confirmación con comentario único
  const ctxInvitado = await browser.newContext(opcionesContexto(info, { reducedMotion: "reduce" }));
  const invitado = await ctxInvitado.newPage();
  const confirmar = async (token: string, asiste: boolean, pases: string | null, comentario: string) => {
    await invitado.goto(`/i/${slug}/${token}`);
    const conf = invitado.locator("#confirmacion");
    await expect(conf).toBeVisible();
    await conf.getByText(asiste ? "Sí asistiremos" : "No podremos asistir").click();
    if (pases) await conf.locator("select[name=pases]").selectOption(pases);
    await conf.getByLabel(/Comentario para los festejados/).fill(comentario);
    await conf.getByRole("button", { name: /Enviar respuesta|Guardar cambios/ }).click();
    await expect(invitado.getByText(/Gracias/).first()).toBeVisible();
  };
  await invitado.goto(`/i/${slug}/${perez.token}`);
  await expect(invitado.locator(".sobre")).toContainText(festejados);
  await expect(invitado.locator("header").first()).toContainText("Familia Pérez, tienen 4 pases reservados");
  await invitado.locator("#confirmacion").getByText("Sí asistiremos").click();
  await expect(invitado.locator("#confirmacion select[name=pases] option")).toHaveText(["1", "2", "3", "4"]);
  await esperarSinDesborde(invitado);
  await confirmar(perez.token, true, "3", "¡Muchas felicidades!");
  await expect(invitado.getByText("Confirmaste 3 pases", { exact: false })).toBeVisible();
  await confirmar(perez.token, false, null, "Lo sentimos, ¡felicidades!");
  const confirmaciones = await consulta(`select asiste, comentario from "Confirmacion" where "invitadoId"=$1`, [perez.id]);
  expect(confirmaciones).toHaveLength(1);
  expect(confirmaciones[0]).toMatchObject({ asiste: false, comentario: "Lo sentimos, ¡felicidades!" });

  // 10–11. Más invitados; López confirma 3; Ruiz no responde → resumen del cliente
  const lopez = await crearInvitado(invitacionId, "Familia López", 5);
  await crearInvitado(invitacionId, "Familia Ruiz", 2);
  await confirmar(lopez.token, true, "3", "");
  await ana.goto(`/panel/${invitacionId}`);
  const tablero = ana.locator("main").last();
  await expect(tablero).toContainText(/Pases asignados\s*11/);
  await expect(tablero).not.toContainText("/ 300");
  await expect(tablero).toContainText(/Confirmados\s*1 invitado\s*3 pases confirmados/);
  await expect(tablero).toContainText(/Rechazados\s*1 invitado\s*4 pases asignados/);
  await expect(tablero).toContainText(/Pendientes\s*1 invitado\s*2 pases asignados/);
  await esperarSinDesborde(ana);
  await ana.goto(`/panel/${invitacionId}/invitados`);
  const vistas = async () => (await consulta<{ n: number }>(`select "vistasTotales" n from "Invitado" where id=$1`, [perez.id]))[0].n;
  await expect.poll(vistas).toBeGreaterThanOrEqual(1);
  await esperarSinDesborde(ana);

  // 12. Exportar con el filtro activo
  const respuesta = await ana.request.get(`/panel/${invitacionId}/invitados/exportar.xlsx?filtro=confirmados`);
  expect(respuesta.status()).toBe(200);
  const libro = new ExcelJS.Workbook();
  await libro.xlsx.load((await respuesta.body()) as unknown as ArrayBuffer);
  const hoja = libro.getWorksheet("Seguimiento")!;
  expect((hoja.getRow(1).values as unknown[]).slice(1)).toEqual([
    "Nombre", "Pases asignados", "Teléfono", "Enviado", "Último envío", "Número de envíos", "Vistas",
    "Última vista", "Confirmación", "Pases confirmados", "Comentario", "Estado del comentario", "Notas", "Link",
  ]);
  expect(hoja.rowCount).toBe(2);
  expect(hoja.getRow(2).getCell(1).value).toBe("Familia López");

  await ctxAna.close();
  await ctxInvitado.close();
});
