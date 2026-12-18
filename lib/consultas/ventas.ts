import "server-only";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/dal";
import { centavosAPesos } from "@/lib/dinero";
import { formatearDia, formatearFechaLarga, utcAValorDatetimeLocal } from "@/lib/fechas";
import { saldo } from "@/lib/reglas/pagos";

// Venta de una invitación con sus pagos (HU-13) y ajustes generales. Solo administrador.

export async function obtenerVentaDeInvitacion(invitacionId: string) {
  await requireAdmin();
  const invitacion = await db.invitacion.findUnique({
    where: { id: invitacionId },
    select: {
      id: true,
      festejados: true,
      tipoEvento: true,
      fechaEvento: true,
      cliente: { select: { id: true, nombreCompleto: true } },
      venta: {
        select: {
          id: true,
          precioCentavos: true,
          fechaVenta: true,
          pagos: {
            orderBy: [{ fecha: "desc" }, { creadoEn: "desc" }],
            select: { id: true, fecha: true, montoCentavos: true, metodo: true, nota: true },
          },
        },
      },
    },
  });
  if (!invitacion?.venta) return null;

  const { venta, ...datos } = invitacion;
  const pagado = venta.pagos.reduce((suma, pago) => suma + pago.montoCentavos, 0);
  return {
    ...datos,
    venta: {
      id: venta.id,
      fechaVenta: venta.fechaVenta,
      fechaVentaTexto: formatearDia(venta.fechaVenta),
      precioCentavos: venta.precioCentavos,
      pagadoCentavos: pagado,
      saldoCentavos: saldo(venta.precioCentavos, pagado),
      pagos: venta.pagos.map((pago) => ({
        ...pago,
        fechaTexto: formatearFechaLarga(pago.fecha),
        // Valores para el formulario de edición (hora de CDMX, pesos).
        valorFecha: utcAValorDatetimeLocal(pago.fecha),
        valorMonto: centavosAPesos(pago.montoCentavos),
      })),
    },
  };
}

export type VentaDeInvitacion = NonNullable<Awaited<ReturnType<typeof obtenerVentaDeInvitacion>>>;
export type PagoDeVenta = VentaDeInvitacion["venta"]["pagos"][number];

export async function obtenerPrecioBase(): Promise<number> {
  await requireAdmin();
  const ajustes = await db.ajustes.findUnique({ where: { id: 1 }, select: { precioBaseCentavos: true } });
  return ajustes?.precioBaseCentavos ?? 0;
}
