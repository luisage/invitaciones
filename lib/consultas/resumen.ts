import "server-only";
import { db } from "@/lib/db";
import { requireAccesoInvitacion } from "@/lib/auth/dal";
import { diasRestantes, formatearDia, formatearFechaLarga } from "@/lib/fechas";
import { ordenarItinerario } from "@/lib/reglas/fechas-invitacion";
import { MAX_PASES_INVITACION } from "@/lib/reglas/pases";
import { calcularGrupos, estadoConfirmacion } from "@/lib/reglas/seguimiento";

// Tablero del cliente (HU-20): días restantes, "pases asignados / 300", grupos Confirmados /
// Rechazados / Pendientes (data-model.md → "Grupos del resumen"), enviados vs. no enviados, vistos
// sin confirmar con su número de vistas e itinerario. Verifica el acceso en la DAL (RN-08).

export async function obtenerResumen(invitacionId: string, ahora: Date = new Date()) {
  await requireAccesoInvitacion(invitacionId);
  const invitacion = await db.invitacion.findUniqueOrThrow({
    where: { id: invitacionId },
    select: {
      fechaEvento: true,
      fechaLimiteConfirmacion: true,
      itinerario: { select: { nombre: true, fechaHora: true, ordenCaptura: true } },
      invitados: {
        orderBy: [{ vistasTotales: "desc" }, { nombre: "asc" }],
        select: {
          nombre: true,
          pases: true,
          enviado: true,
          vistasTotales: true,
          confirmacion: { select: { asiste: true, pasesConfirmados: true } },
        },
      },
    },
  });

  const { invitados } = invitacion;
  const enviados = invitados.filter((invitado) => invitado.enviado).length;

  return {
    diasEvento: diasRestantes(invitacion.fechaEvento, ahora),
    fechaEvento: formatearFechaLarga(invitacion.fechaEvento),
    diasLimite: diasRestantes(invitacion.fechaLimiteConfirmacion, ahora),
    fechaLimite: formatearDia(invitacion.fechaLimiteConfirmacion),
    totalInvitados: invitados.length,
    pasesAsignados: invitados.reduce((suma, invitado) => suma + invitado.pases, 0),
    maxPases: MAX_PASES_INVITACION,
    grupos: calcularGrupos(invitados),
    enviados,
    noEnviados: invitados.length - enviados,
    vistosSinConfirmar: invitados
      .filter((invitado) => invitado.vistasTotales > 0 && estadoConfirmacion(invitado) === "PENDIENTE")
      .map(({ nombre, vistasTotales }) => ({ nombre, vistas: vistasTotales })),
    itinerario: ordenarItinerario(invitacion.itinerario).map((momento) => ({
      nombre: momento.nombre,
      fechaHora: formatearFechaLarga(momento.fechaHora),
    })),
  };
}

export type Resumen = Awaited<ReturnType<typeof obtenerResumen>>;
