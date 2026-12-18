import "server-only";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/dal";
import { formatearDia, formatearFechaLarga, formatearMes, hoyCdmx, inicioDeMes, diaCdmxAUtc, type ClaveDia } from "@/lib/fechas";
import { estaActiva } from "@/lib/reglas/activacion";
import { saldo } from "@/lib/reglas/pagos";
import { agruparPorPeriodo, rangoUtc, totales, type Agrupacion } from "@/lib/reglas/reportes";
import { dia } from "@/lib/validacion/comunes";

// Reportes del negocio (HU-14, research R17), solo administrador:
//   ventas por día/mes de CDMX según Venta.fechaVenta (no Invitacion.creadoEn),
//   ingresos por día/mes según Pago.fecha, dentro del rango elegido;
//   saldos pendientes (ventas con saldo > 0) e invitaciones activas, a hoy.

export type FiltroReportes = { desde: ClaveDia; hasta: ClaveDia; agrupacion: Agrupacion };

/** Lee `?desde=&hasta=&agrupar=`; valores inválidos → este mes (del día 1 a hoy, CDMX). */
export function leerFiltroReportes(parametros: Record<string, string | string[] | undefined>, ahora: Date): FiltroReportes {
  const hoy = hoyCdmx(ahora);
  const valido = (valor: unknown) => (typeof valor === "string" && dia.safeParse(valor).success ? valor : null);
  let desde = valido(parametros.desde) ?? inicioDeMes(hoy);
  let hasta = valido(parametros.hasta) ?? hoy;
  if (desde > hasta) [desde, hasta] = [hasta, desde];
  return { desde, hasta, agrupacion: parametros.agrupar === "mes" ? "mes" : "dia" };
}

function etiquetaPeriodo(clave: string, agrupacion: Agrupacion): string {
  return agrupacion === "dia" ? formatearDia(diaCdmxAUtc(clave)) : formatearMes(clave);
}

export async function obtenerReportes(filtro: FiltroReportes, ahora: Date) {
  await requireAdmin();
  const { inicio, fin } = rangoUtc(filtro.desde, filtro.hasta);

  const [ventas, pagos, ventasConPagos, invitaciones] = await Promise.all([
    db.venta.findMany({ where: { fechaVenta: { gte: inicio, lt: fin } }, select: { fechaVenta: true, precioCentavos: true } }),
    db.pago.findMany({ where: { fecha: { gte: inicio, lt: fin } }, select: { fecha: true, montoCentavos: true } }),
    db.venta.findMany({
      select: {
        precioCentavos: true,
        pagos: { select: { montoCentavos: true } },
        invitacion: { select: { id: true, festejados: true, tipoEvento: true, fechaEvento: true, cliente: { select: { nombreCompleto: true } } } },
      },
    }),
    db.invitacion.findMany({
      orderBy: { fechaEvento: "asc" },
      select: {
        id: true,
        festejados: true,
        tipoEvento: true,
        fechaEvento: true,
        modoActivacion: true,
        desactivacionAutomaticaEn: true,
        cliente: { select: { nombreCompleto: true } },
      },
    }),
  ]);

  const conEtiqueta = (filas: ReturnType<typeof agruparPorPeriodo>) =>
    filas.map((fila) => ({ ...fila, periodo: etiquetaPeriodo(fila.clave, filtro.agrupacion) }));
  const filasVentas = agruparPorPeriodo(
    ventas.map((venta) => ({ fecha: venta.fechaVenta, montoCentavos: venta.precioCentavos })),
    filtro.agrupacion,
  );
  const filasIngresos = agruparPorPeriodo(
    pagos.map((pago) => ({ fecha: pago.fecha, montoCentavos: pago.montoCentavos })),
    filtro.agrupacion,
  );

  const saldos = ventasConPagos
    .map(({ precioCentavos, pagos: lista, invitacion }) => {
      const pagado = lista.reduce((suma, pago) => suma + pago.montoCentavos, 0);
      return {
        invitacionId: invitacion.id,
        festejados: invitacion.festejados,
        tipoEvento: invitacion.tipoEvento,
        cliente: invitacion.cliente.nombreCompleto,
        fechaEvento: formatearDia(invitacion.fechaEvento),
        totalCentavos: precioCentavos,
        pagadoCentavos: pagado,
        saldoCentavos: saldo(precioCentavos, pagado),
      };
    })
    .filter((fila) => fila.saldoCentavos > 0)
    .sort((a, b) => b.saldoCentavos - a.saldoCentavos);

  const activas = invitaciones
    .filter((invitacion) => estaActiva(invitacion, ahora))
    .map((invitacion) => ({
      invitacionId: invitacion.id,
      festejados: invitacion.festejados,
      tipoEvento: invitacion.tipoEvento,
      cliente: invitacion.cliente.nombreCompleto,
      fechaEvento: formatearFechaLarga(invitacion.fechaEvento),
      manual: invitacion.modoActivacion === "ACTIVA_MANUAL",
    }));

  return {
    filtro,
    rangoTexto: `${formatearDia(diaCdmxAUtc(filtro.desde))} – ${formatearDia(diaCdmxAUtc(filtro.hasta))}`,
    ventas: { filas: conEtiqueta(filasVentas), total: totales(filasVentas) },
    ingresos: { filas: conEtiqueta(filasIngresos), total: totales(filasIngresos) },
    saldos: { filas: saldos, totalCentavos: saldos.reduce((suma, fila) => suma + fila.saldoCentavos, 0) },
    activas,
  };
}

export type Reportes = Awaited<ReturnType<typeof obtenerReportes>>;
