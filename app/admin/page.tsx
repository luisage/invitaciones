import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { TablaResponsiva } from "@/components/ui/TablaResponsiva";
import { paraPagina } from "@/lib/auth/dal";
import { leerFiltroReportes, obtenerReportes, type FiltroReportes, type Reportes } from "@/lib/consultas/reportes";
import { formatearMxn } from "@/lib/dinero";
import { tituloEvento } from "@/lib/etiquetas";
import { hoyCdmx, inicioDeMes, sumarDias } from "@/lib/fechas";

export const metadata: Metadata = { title: "Reportes" };

// Reportes del negocio (HU-14): ventas (por fecha de venta) e ingresos (por fecha de pago) por día
// o por mes de CDMX dentro de un rango; saldos pendientes e invitaciones activas a hoy. El filtro
// es un formulario GET (funciona sin JavaScript y el enlace se puede compartir).

type Props = PageProps<"/admin">;

export default function PaginaReportes({ searchParams }: Props) {
  return (
    <section className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-neutral-900">Reportes</h1>
      <Suspense fallback={<p className="text-neutral-600">Cargando reportes…</p>}>
        <Tablero searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function Tablero({ searchParams }: Pick<Props, "searchParams">) {
  const parametros = await searchParams;
  await connection();
  const ahora = new Date();
  const filtro = leerFiltroReportes(parametros, ahora);
  const reportes = await paraPagina(obtenerReportes(filtro, ahora));

  return (
    <>
      <Filtro filtro={filtro} hoy={hoyCdmx(ahora)} />
      <p className="capitalize-first text-neutral-700">
        {reportes.rangoTexto} · por {filtro.agrupacion === "dia" ? "día" : "mes"}
      </p>

      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Dato titulo="Ventas del periodo" valor={formatearMxn(reportes.ventas.total.montoCentavos)}>
          {reportes.ventas.total.cantidad} {reportes.ventas.total.cantidad === 1 ? "invitación vendida" : "invitaciones vendidas"}
        </Dato>
        <Dato titulo="Ingresos del periodo" valor={formatearMxn(reportes.ingresos.total.montoCentavos)}>
          {reportes.ingresos.total.cantidad} {reportes.ingresos.total.cantidad === 1 ? "pago" : "pagos"}
        </Dato>
        <Dato titulo="Saldos pendientes (a hoy)" valor={formatearMxn(reportes.saldos.totalCentavos)}>
          {reportes.saldos.filas.length} {reportes.saldos.filas.length === 1 ? "venta" : "ventas"} con saldo
        </Dato>
        <Dato titulo="Invitaciones activas (a hoy)" valor={String(reportes.activas.length)}>
          <Link href="/admin/invitaciones" className="underline underline-offset-4">
            Ver todas
          </Link>
        </Dato>
      </dl>

      <div className="grid gap-6 xl:grid-cols-2">
        <Bloque titulo="Ventas" nota="Por fecha de venta">
          <TablaPeriodos filas={reportes.ventas.filas} cantidad="Invitaciones" monto="Monto vendido" vacio="Sin ventas en este periodo." />
        </Bloque>
        <Bloque titulo="Ingresos" nota="Por fecha de pago">
          <TablaPeriodos filas={reportes.ingresos.filas} cantidad="Pagos" monto="Monto recibido" vacio="Sin pagos en este periodo." />
        </Bloque>
      </div>

      <Bloque titulo="Saldos pendientes" nota="Ventas con saldo mayor a $0.00, sin importar el periodo">
        <TablaResponsiva
          filas={reportes.saldos.filas}
          clave={(fila) => fila.invitacionId}
          vacio="No hay saldos pendientes."
          tituloTarjeta={(fila) => tituloEvento(fila.tipoEvento, fila.festejados)}
          columnas={[
            {
              titulo: "Invitación",
              soloTabla: true,
              celda: (fila) => (
                <Link href={`/admin/invitaciones/${fila.invitacionId}/venta`} className="underline-offset-4 hover:underline">
                  {tituloEvento(fila.tipoEvento, fila.festejados)}
                </Link>
              ),
            },
            { titulo: "Cliente", celda: (fila) => fila.cliente },
            { titulo: "Evento", celda: (fila) => <span className="capitalize-first block">{fila.fechaEvento}</span> },
            { titulo: "Total", celda: (fila) => formatearMxn(fila.totalCentavos), alineacion: "derecha" },
            { titulo: "Pagado", celda: (fila) => formatearMxn(fila.pagadoCentavos), alineacion: "derecha" },
            { titulo: "Saldo", celda: (fila) => <strong>{formatearMxn(fila.saldoCentavos)}</strong>, alineacion: "derecha" },
          ]}
          accionesTarjeta={(fila) => (
            <Link href={`/admin/invitaciones/${fila.invitacionId}/venta`} className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">
              Ver venta y pagos
            </Link>
          )}
        />
      </Bloque>

      <Bloque titulo="Invitaciones activas" nota="Hoy, incluidas las reactivadas manualmente">
        <TablaResponsiva
          filas={reportes.activas}
          clave={(fila) => fila.invitacionId}
          vacio="No hay invitaciones activas."
          tituloTarjeta={(fila) => tituloEvento(fila.tipoEvento, fila.festejados)}
          columnas={[
            {
              titulo: "Invitación",
              soloTabla: true,
              celda: (fila) => (
                <Link href={`/admin/invitaciones/${fila.invitacionId}`} className="underline-offset-4 hover:underline">
                  {tituloEvento(fila.tipoEvento, fila.festejados)}
                </Link>
              ),
            },
            { titulo: "Cliente", celda: (fila) => fila.cliente },
            { titulo: "Evento", celda: (fila) => <span className="capitalize-first block">{fila.fechaEvento}</span> },
            { titulo: "Activación", celda: (fila) => (fila.manual ? "Reactivada manualmente" : "Automática") },
          ]}
        />
      </Bloque>
    </>
  );
}

const ESTILO_CONTROL =
  "block min-h-11 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-base text-neutral-900 focus:outline-2 focus:outline-offset-1 focus:outline-neutral-900";

function Filtro({ filtro, hoy }: { filtro: FiltroReportes; hoy: string }) {
  const mesPasadoFin = sumarDias(inicioDeMes(hoy), -1);
  const atajos = [
    { texto: "Este mes", desde: inicioDeMes(hoy), hasta: hoy, agrupar: "dia" },
    { texto: "Mes pasado", desde: inicioDeMes(mesPasadoFin), hasta: mesPasadoFin, agrupar: "dia" },
    { texto: "Últimos 30 días", desde: sumarDias(hoy, -29), hasta: hoy, agrupar: "dia" },
    { texto: "Este año", desde: `${hoy.slice(0, 4)}-01-01`, hasta: hoy, agrupar: "mes" },
  ];
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-neutral-200 bg-white p-4">
      <form method="get" action="/admin" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end">
        <label className="flex flex-col gap-1 text-sm font-medium text-neutral-800">
          Desde
          <input type="date" name="desde" defaultValue={filtro.desde} max={hoy} className={ESTILO_CONTROL} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-neutral-800">
          Hasta
          <input type="date" name="hasta" defaultValue={filtro.hasta} className={ESTILO_CONTROL} />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-neutral-800">
          Agrupar por
          <select name="agrupar" defaultValue={filtro.agrupacion} className={ESTILO_CONTROL}>
            <option value="dia">Día</option>
            <option value="mes">Mes</option>
          </select>
        </label>
        <button
          type="submit"
          className="inline-flex min-h-11 items-center justify-center rounded-lg bg-neutral-900 px-4 text-base font-medium text-white hover:bg-neutral-700"
        >
          Ver reporte
        </button>
      </form>
      <nav aria-label="Periodos rápidos" className="flex flex-wrap gap-2">
        {atajos.map((atajo) => (
          <Link
            key={atajo.texto}
            href={`/admin?desde=${atajo.desde}&hasta=${atajo.hasta}&agrupar=${atajo.agrupar}`}
            className="inline-flex min-h-11 items-center rounded-full border border-neutral-300 px-4 text-sm text-neutral-800 hover:bg-neutral-100"
          >
            {atajo.texto}
          </Link>
        ))}
      </nav>
    </div>
  );
}

function TablaPeriodos({
  filas,
  cantidad,
  monto,
  vacio,
}: {
  filas: Reportes["ventas"]["filas"];
  cantidad: string;
  monto: string;
  vacio: string;
}) {
  return (
    <TablaResponsiva
      filas={filas}
      clave={(fila) => fila.clave}
      vacio={vacio}
      tituloTarjeta={(fila) => <span className="capitalize-first block">{fila.periodo}</span>}
      columnas={[
        { titulo: "Periodo", celda: (fila) => <span className="capitalize-first block">{fila.periodo}</span>, soloTabla: true },
        { titulo: cantidad, celda: (fila) => fila.cantidad, alineacion: "derecha" },
        { titulo: monto, celda: (fila) => formatearMxn(fila.montoCentavos), alineacion: "derecha" },
      ]}
    />
  );
}

function Bloque({ titulo, nota, children }: { titulo: string; nota: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <div>
        <h2 className="text-lg font-semibold text-neutral-900">{titulo}</h2>
        <p className="text-sm text-neutral-600">{nota}</p>
      </div>
      {children}
    </section>
  );
}

function Dato({ titulo, valor, children }: { titulo: string; valor: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-neutral-200 bg-white p-4">
      <dt className="text-sm text-neutral-600">{titulo}</dt>
      <dd className="text-2xl font-semibold text-neutral-900">{valor}</dd>
      <dd className="text-sm text-neutral-600">{children}</dd>
    </div>
  );
}
