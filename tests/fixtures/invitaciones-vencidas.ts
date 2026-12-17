import type { PrismaClient } from "@/lib/generated/prisma/client";
import {
  cdmxLocalAUtc,
  claveDiaCdmx,
  diaCdmxAUtc,
  fechaDesactivacionAutomatica,
  sumarDias,
} from "@/lib/fechas";
import { generarToken } from "@/lib/tokens";

// Datos de prueba que la UI no permite crear (eventos y fechas límite en el pasado). Los usan las
// pruebas de integración y E2E, siempre contra la base de pruebas (DATABASE_URL_TEST).

const TABLAS = [
  "LimiteEnvio",
  "MensajeContacto",
  "TrabajoRealizado",
  "Ajustes",
  "Resena",
  "Pago",
  "Venta",
  "Vista",
  "Confirmacion",
  "Invitado",
  "RegaloLink",
  "MomentoItinerario",
  "Invitacion",
  "Archivo",
  "Cliente",
  "Sesion",
  "Usuario",
];

/** Vacía todas las tablas. Se niega a correr si la conexión no es la base de pruebas. */
export async function limpiarBaseDePruebas(db: PrismaClient): Promise<void> {
  const prueba = process.env.DATABASE_URL_TEST;
  if (!prueba || process.env.DATABASE_URL !== prueba) {
    throw new Error("limpiarBaseDePruebas solo corre contra DATABASE_URL_TEST.");
  }
  const lista = TABLAS.map((tabla) => `"${tabla}"`).join(", ");
  await db.$executeRawUnsafe(`TRUNCATE TABLE ${lista} RESTART IDENTITY CASCADE`);
}

export async function crearAdmin(db: PrismaClient, usuario = "admin.pruebas") {
  return db.usuario.create({
    data: { usuario, hashContrasena: "sin-uso-en-pruebas", rol: "ADMIN" },
  });
}

export async function crearCliente(
  db: PrismaClient,
  { usuario, activo = true }: { usuario: string; activo?: boolean },
) {
  const creado = await db.usuario.create({
    data: {
      usuario,
      hashContrasena: "sin-uso-en-pruebas",
      rol: "CLIENTE",
      activo,
      cliente: { create: { nombreCompleto: `Cliente ${usuario}`, telefono: "5512345678" } },
    },
    include: { cliente: true },
  });
  return { usuarioId: creado.id, clienteId: creado.cliente!.id };
}

type DatosInvitacion = {
  clienteId: string;
  slug: string;
  /** Fecha y hora de la fiesta en CDMX: `YYYY-MM-DDTHH:mm`. */
  evento: string;
  /** Día límite en CDMX: `YYYY-MM-DD`. */
  limite: string;
};

/** Invitación con su venta (la UI siempre crea ambas juntas). */
export async function crearInvitacion(db: PrismaClient, datos: DatosInvitacion) {
  const fechaEvento = cdmxLocalAUtc(datos.evento);
  return db.invitacion.create({
    data: {
      clienteId: datos.clienteId,
      tipoEvento: "BODA",
      festejados: "Ana & Luis",
      fechaEvento,
      fechaLimiteConfirmacion: diaCdmxAUtc(datos.limite),
      slug: datos.slug,
      colorPrincipal: "#8A6D3B",
      colorSecundario: "#F5EFE6",
      tipoPortada: "IMAGEN",
      desactivacionAutomaticaEn: fechaDesactivacionAutomatica(fechaEvento),
      venta: {
        create: { precioCentavos: 150000, fechaVenta: diaCdmxAUtc(sumarDias(datos.limite, -20)) },
      },
    },
  });
}

async function crearInvitadosDeEjemplo(db: PrismaClient, invitacionId: string, ahora: Date) {
  const perez = await db.invitado.create({
    data: {
      invitacionId,
      nombre: "Familia Pérez",
      nombreNormalizado: "familia perez",
      pases: 4,
      token: generarToken(),
      enviado: true,
      numeroEnvios: 1,
      ultimoEnvioEn: ahora,
      confirmacion: {
        create: {
          asiste: true,
          pasesConfirmados: 3,
          modificadoEn: ahora,
          comentario: "¡Muchas felicidades!",
          estadoComentario: "PENDIENTE",
          comentarioModificadoEn: ahora,
        },
      },
    },
  });
  const ruiz = await db.invitado.create({
    data: {
      invitacionId,
      nombre: "Familia Ruiz",
      nombreNormalizado: "familia ruiz",
      pases: 2,
      token: generarToken(),
    },
  });
  return { perez, ruiz };
}

function aTextoCdmx(dia: string, hora = "13:00"): string {
  return `${dia}T${hora}`;
}

/** Evento hace 11 días: ya pasó su desactivación automática (evento + 10 días). */
export async function crearInvitacionEventoHace11Dias(
  db: PrismaClient,
  clienteId: string,
  ahora: Date = new Date(),
) {
  const diaEvento = sumarDias(claveDiaCdmx(ahora), -11);
  const invitacion = await crearInvitacion(db, {
    clienteId,
    slug: `evento-pasado-${generarToken(6).toLowerCase()}`,
    evento: aTextoCdmx(diaEvento),
    limite: sumarDias(diaEvento, -7),
  });
  return { invitacion, ...(await crearInvitadosDeEjemplo(db, invitacion.id, ahora)) };
}

/** Evento dentro de 5 días con la fecha límite de confirmación vencida (ayer). */
export async function crearInvitacionFechaLimiteVencida(
  db: PrismaClient,
  clienteId: string,
  ahora: Date = new Date(),
) {
  const hoy = claveDiaCdmx(ahora);
  const invitacion = await crearInvitacion(db, {
    clienteId,
    slug: `limite-vencido-${generarToken(6).toLowerCase()}`,
    evento: aTextoCdmx(sumarDias(hoy, 5)),
    limite: sumarDias(hoy, -1),
  });
  return { invitacion, ...(await crearInvitadosDeEjemplo(db, invitacion.id, ahora)) };
}
