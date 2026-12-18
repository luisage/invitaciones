import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/lib/generated/prisma/client";
import { hashearContrasena } from "@/lib/auth/contrasenas";
import {
  crearInvitacion,
  crearInvitacionEventoHace11Dias,
  crearInvitacionFechaLimiteVencida,
  limpiarBaseDePruebas,
} from "@/tests/fixtures/invitaciones-vencidas";

// Datos de las pruebas E2E que necesitan Prisma (las fixtures compartidas con las pruebas de
// integración). Playwright carga los .ts como CommonJS y el cliente de Prisma generado es ESM, así
// que los ayudantes ejecutan este archivo con `tsx` y leen el resultado (JSON) de la salida.
// Siempre contra la BASE DE PRUEBAS.
//
//   tsx tests/e2e/datos.ts <accion> [argumentos…]

process.loadEnvFile(".env");
const url = process.env.DATABASE_URL_TEST;
if (!url) throw new Error("Falta DATABASE_URL_TEST en .env.");
process.env.DATABASE_URL = url;
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });

const acciones: Record<string, (...args: string[]) => Promise<unknown>> = {
  /** Vacía la base y crea el admin de las pruebas y los ajustes. */
  async preparar(usuarioAdmin, contrasenaAdmin) {
    await limpiarBaseDePruebas(db);
    await db.usuario.create({ data: { usuario: usuarioAdmin, hashContrasena: await hashearContrasena(contrasenaAdmin), rol: "ADMIN" } });
    await db.ajustes.create({ data: { id: 1, precioBaseCentavos: 150_000 } });
    return { ok: true };
  },
  async cliente(usuario, contrasena, nombre, activo) {
    const creado = await db.usuario.create({
      data: {
        usuario,
        hashContrasena: await hashearContrasena(contrasena),
        rol: "CLIENTE",
        activo: activo !== "false",
        cliente: { create: { nombreCompleto: nombre, telefono: "5512345678" } },
      },
      include: { cliente: true },
    });
    return { usuarioId: creado.id, clienteId: creado.cliente!.id };
  },
  async invitacion(clienteId, slug, evento, limite) {
    const { id } = await crearInvitacion(db, { clienteId, slug, evento, limite });
    return { id, slug };
  },
  async vencida(clienteId) {
    const { invitacion, perez, ruiz } = await crearInvitacionEventoHace11Dias(db, clienteId);
    return { invitacion: { id: invitacion.id, slug: invitacion.slug }, perez: { id: perez.id, token: perez.token }, ruiz: { id: ruiz.id, token: ruiz.token } };
  },
  async limiteVencido(clienteId) {
    const { invitacion, perez, ruiz } = await crearInvitacionFechaLimiteVencida(db, clienteId);
    return { invitacion: { id: invitacion.id, slug: invitacion.slug }, perez: { id: perez.id, token: perez.token }, ruiz: { id: ruiz.id, token: ruiz.token } };
  },
};

const [accion, ...argumentos] = process.argv.slice(2);
const ejecutar = acciones[accion];
if (!ejecutar) throw new Error(`Acción desconocida: ${accion}`);
ejecutar(...argumentos)
  .then((resultado) => process.stdout.write(JSON.stringify(resultado)))
  .finally(() => db.$disconnect());
