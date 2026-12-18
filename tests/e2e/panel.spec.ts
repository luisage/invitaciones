import ExcelJS from "exceljs";
import { expect, test } from "@playwright/test";
import {
  ADMIN,
  CONTRASENA_CLIENTE,
  crearClienteConAcceso,
  crearInvitacionActiva,
  consulta,
  crearInvitado,
  datos,
  esperarSinDesborde,
  iniciarSesion,
  opcionesContexto,
  sufijo,
} from "@/tests/e2e/ayudantes";

// Importación de Excel, comentarios y activación (quickstart.md §4, §6, §7). Lo que la UI no
// permite crear (eventos y fechas límite pasadas) viene de tests/fixtures/invitaciones-vencidas.ts
// (a través de tests/e2e/datos.ts).

type Vencida = { invitacion: { id: string; slug: string }; perez: { id: string; token: string }; ruiz: { id: string; token: string } };

const invitados = async (invitacionId: string) =>
  (await consulta<{ n: number }>(`select count(*)::int n from "Invitado" where "invitacionId"=$1`, [invitacionId]))[0].n;

async function excel(filas: unknown[][]): Promise<Buffer> {
  const libro = new ExcelJS.Workbook();
  const hoja = libro.addWorksheet("Invitados");
  [["Nombre", "Pases", "Teléfono", "Notas"], ...filas].forEach((fila) => hoja.addRow(fila));
  return Buffer.from(await libro.xlsx.writeBuffer());
}

test.describe("panel del cliente", () => {
  test("importar desde Excel: vista previa con errores y duplicados; límite de 300", async ({ page }, info) => {
    const s = sufijo(info);
    const ana = crearClienteConAcceso(`ana.${s}`);
    const invitacion = crearInvitacionActiva(ana.clienteId, `importar-${s}`);
    await crearInvitado(invitacion.id, "Familia Pérez", 4);

    await iniciarSesion(page, `ana.${s}`, CONTRASENA_CLIENTE);
    await page.goto(`/panel/${invitacion.id}/importar`);
    const plantilla = await page.request.get(`/panel/${invitacion.id}/invitados/plantilla.xlsx`);
    expect(plantilla.status()).toBe(200);

    const subir = async (nombre: string, contenido: Buffer) => {
      await page.locator("input[type=file]").setInputFiles({ name: nombre, mimeType: "application/octet-stream", buffer: contenido });
      await page.getByRole("button", { name: "Revisar archivo" }).click();
    };

    // Una válida, sin nombre, pases 0, teléfono de 9 dígitos y un duplicado
    await subir("lista.xlsx", await excel([["Familia Ruiz", 2, "55 1234-5678", "Primos"], ["", 3], ["Familia López", 0], ["Familia Díaz", 2, "551234567"], ["familia PEREZ", 3]]));
    await expect(page.getByText("3. Revisa y confirma")).toBeVisible();
    await expect(page.getByText("Filas válidas (2) · 1 con advertencia de duplicado")).toBeVisible();
    await expect(page.getByText("Filas con error (3)", { exact: false })).toBeVisible();
    await expect(page.getByText("Falta el nombre")).toBeVisible();
    await esperarSinDesborde(page);
    await page.getByRole("button", { name: "Importar 1 invitado" }).click();
    await expect(page.getByText("Se importaron 1 invitado", { exact: false })).toBeVisible();
    expect(await invitados(invitacion.id)).toBe(2);

    // Archivo que no es .xlsx → error general
    await subir("lista.csv", Buffer.from("Nombre,Pases\nAna,2\n"));
    await expect(page.getByText("El archivo debe ser un Excel (.xlsx)", { exact: false })).toBeVisible();

    // 280 + 30 → sobran 10; omitir el duplicado de 15 no reduce el cálculo
    await consulta(`update "Invitado" set pases=278 where "invitacionId"=$1 and nombre='Familia Pérez'`, [invitacion.id]);
    await subir("limite.xlsx", await excel([["Familia Pérez", 15], ["Familia Nueva", 15]]));
    await expect(page.getByText("La importación supera el límite de 300 pases por 10 pases.", { exact: false })).toBeVisible();
    await expect(page.getByRole("button", { name: /Importar/ }).last()).toBeDisabled();
    expect(await invitados(invitacion.id)).toBe(2);
  });

  test("comentarios: pendiente → aprobado se muestra; editado vuelve a pendiente", async ({ browser, page }, info) => {
    const s = sufijo(info);
    const ana = crearClienteConAcceso(`ana.${s}`);
    const invitacion = crearInvitacionActiva(ana.clienteId, `comentarios-${s}`);
    const perez = await crearInvitado(invitacion.id, "Familia Pérez", 4);
    const linkPerez = `/i/${invitacion.slug}/${perez.token}`;

    const ctxInvitado = await browser.newContext(opcionesContexto(info, { reducedMotion: "reduce" }));
    const invitado = await ctxInvitado.newPage();
    const comentar = async (texto: string) => {
      await invitado.goto(linkPerez);
      const conf = invitado.locator("#confirmacion");
      if (await conf.getByRole("button", { name: "Cambiar mi respuesta" }).count()) {
        await conf.getByRole("button", { name: "Cambiar mi respuesta" }).click();
      }
      await conf.getByText("Sí asistiremos").click();
      await conf.getByLabel(/Comentario para los festejados/).fill(texto);
      await conf.getByRole("button", { name: /Enviar respuesta|Guardar cambios/ }).click();
      await expect(invitado.getByText(/Gracias/).first()).toBeVisible();
    };
    const listaPublica = async () => {
      await invitado.goto(linkPerez);
      await expect(invitado.locator("#confirmacion")).toBeVisible();
      return invitado.locator("#comentarios").innerText();
    };

    await comentar("¡Muchas felicidades!");
    expect(await listaPublica()).not.toContain("Muchas felicidades");

    await iniciarSesion(page, `ana.${s}`, CONTRASENA_CLIENTE);
    await page.goto(`/panel/${invitacion.id}/comentarios`);
    await page.getByRole("button", { name: "Aprobar el comentario de Familia Pérez" }).click();
    await expect(page.getByText("Comentario de Familia Pérez aprobado", { exact: false })).toBeVisible();
    await esperarSinDesborde(page);
    expect(await listaPublica()).toContain("— Familia Pérez");

    await comentar("¡Felicidades otra vez!");
    expect((await consulta<{ e: string }>(`select "estadoComentario" e from "Confirmacion" where "invitadoId"=$1`, [perez.id]))[0].e).toBe("PENDIENTE");
    expect(await listaPublica()).not.toContain("Felicidades otra vez");
    await ctxInvitado.close();
  });

  test("activación: desactivar retira el link; un evento de hace 11 días se desactiva solo y al reactivarlo sigue activo", async ({ browser, page }, info) => {
    const s = sufijo(info);
    const ana = crearClienteConAcceso(`ana.${s}`, `Ana ${s}`);
    const activa = crearInvitacionActiva(ana.clienteId, `activa-${s}`);
    await consulta(`update "Invitacion" set festejados=$2 where id=$1`, [activa.id, `Activa ${s}`]);
    const perez = await crearInvitado(activa.id, "Familia Pérez", 4);
    const vencida = datos<Vencida>("vencida", ana.clienteId);
    await consulta(`update "Invitacion" set festejados=$2 where id=$1`, [vencida.invitacion.id, `Vencida ${s}`]);

    await iniciarSesion(page, ADMIN.usuario, ADMIN.contrasena);
    await page.goto("/admin/invitaciones");
    const tarjeta = (texto: string) =>
      info.project.name === "celular-360" ? page.locator("li", { hasText: texto }) : page.locator("tr", { hasText: texto });
    await expect(tarjeta(`Vencida ${s}`)).toContainText("Inactiva");

    // Desactivar → el invitado ve el aviso; el cliente queda en solo lectura
    await tarjeta(`Activa ${s}`).getByRole("button", { name: "Desactivar" }).click();
    await page.getByRole("dialog", { name: /Desactivar la invitación/ }).getByRole("button", { name: "Desactivar" }).click();
    await expect(tarjeta(`Activa ${s}`)).toContainText("Desactivada manualmente");
    const ctxInvitado = await browser.newContext(opcionesContexto(info));
    const invitado = await ctxInvitado.newPage();
    await invitado.goto(`/i/${activa.slug}/${perez.token}`);
    await expect(invitado.getByText("Esta invitación ya no está disponible")).toBeVisible();
    await expect(invitado.getByText(`Activa ${s}`)).toBeVisible();

    const ctxAna = await browser.newContext(opcionesContexto(info));
    const anaPagina = await ctxAna.newPage();
    await iniciarSesion(anaPagina, `ana.${s}`, CONTRASENA_CLIENTE);
    await anaPagina.goto(`/panel/${activa.id}/invitados`);
    await expect(anaPagina.getByText("Esta invitación está inactiva", { exact: false })).toBeVisible();
    await expect(anaPagina.getByRole("button", { name: "Agregar invitado" })).toHaveCount(0);

    // Reactivar la vencida → ACTIVA_MANUAL, sigue activa
    await tarjeta(`Vencida ${s}`).getByRole("button", { name: "Activar" }).click();
    await page.getByRole("dialog", { name: /Reactivar la invitación/ }).getByRole("button", { name: "Reactivar" }).click();
    await expect(tarjeta(`Vencida ${s}`)).toContainText("Reactivada manualmente");
    expect((await consulta<{ m: string }>(`select "modoActivacion" m from "Invitacion" where id=$1`, [vencida.invitacion.id]))[0].m).toBe("ACTIVA_MANUAL");
    await invitado.goto(`/i/${vencida.invitacion.slug}/${vencida.ruiz.token}`);
    await expect(invitado.locator("#confirmacion")).toBeVisible();
    await esperarSinDesborde(page);
    await ctxInvitado.close();
    await ctxAna.close();
  });

  test("fecha límite vencida: el invitado ve su respuesta o «No confirmaste a tiempo», sin edición", async ({ page }, info) => {
    const ana = crearClienteConAcceso(`limite.${sufijo(info)}`);
    const { invitacion, perez, ruiz } = datos<Vencida>("limiteVencido", ana.clienteId);
    await page.goto(`/i/${invitacion.slug}/${ruiz.token}`);
    await expect(page.getByText("No confirmaste a tiempo.")).toBeVisible();
    await expect(page.locator("#confirmacion form")).toHaveCount(0);
    await page.goto(`/i/${invitacion.slug}/${perez.token}`);
    await expect(page.locator("#confirmacion")).toContainText("Asistirán con 3 pases.");
    await expect(page.locator("#confirmacion form")).toHaveCount(0);
    await esperarSinDesborde(page);
  });
});
