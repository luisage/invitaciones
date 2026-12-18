"use client";

import { useRef, useState, useTransition } from "react";
import { Boton } from "@/components/ui/Boton";
import { Campo, CampoArea, CampoSelect } from "@/components/ui/Campo";
import { Dialogo } from "@/components/ui/Dialogo";
import { Formulario } from "@/components/ui/Formulario";
import { ModalConfirmacion } from "@/components/ui/ModalConfirmacion";
import { TablaResponsiva } from "@/components/ui/TablaResponsiva";
import { ajustarPrecioVenta, editarPago, eliminarPago, registrarPago } from "@/lib/acciones/ventas";
import type { PagoDeVenta, VentaDeInvitacion } from "@/lib/consultas/ventas";
import { centavosAPesos, formatearMxn } from "@/lib/dinero";
import {
  esquemaEditarPago,
  esquemaPrecioVenta,
  esquemaRegistrarPago,
  ETIQUETA_METODO_PAGO,
  METODOS_PAGO,
} from "@/lib/validacion/ventas";

// Venta de una invitación (HU-13): fecha de venta (solo lectura; se edita en el formulario de la
// invitación), precio ajustable, y pagos con registrar/editar/eliminar. Si un pago hace que lo
// pagado supere el total, se advierte y se pide confirmación. La venta no se puede eliminar (RN-13).

type Venta = VentaDeInvitacion["venta"];

const OPCIONES_METODO = METODOS_PAGO.map((metodo) => ({ valor: metodo, etiqueta: ETIQUETA_METODO_PAGO[metodo] }));

export function VentaInvitacion({ venta, fechaActual }: { venta: Venta; fechaActual: string }) {
  const [claveAlta, setClaveAlta] = useState(0);
  const [aviso, setAviso] = useState<{ texto: string; error?: boolean } | null>(null);
  const [editando, setEditando] = useState<PagoDeVenta | null>(null);
  const [eliminando, setEliminando] = useState<PagoDeVenta | null>(null);
  const [pendienteEliminar, iniciarEliminar] = useTransition();

  function confirmarEliminar() {
    if (!eliminando) return;
    const pago = eliminando;
    iniciarEliminar(async () => {
      const resultado = await eliminarPago({ pagoId: pago.id });
      setEliminando(null);
      setAviso(resultado.ok ? { texto: `Pago de ${formatearMxn(pago.montoCentavos)} eliminado.` } : { texto: resultado.error, error: true });
    });
  }

  const acciones = (pago: PagoDeVenta) => (
    <div className="flex flex-wrap gap-2">
      <Boton variante="secundario" className="text-sm" onClick={() => setEditando(pago)}>
        Editar
      </Boton>
      <Boton
        variante="secundario"
        className="text-sm text-red-800"
        onClick={() => setEliminando(pago)}
        aria-label={`Eliminar pago de ${formatearMxn(pago.montoCentavos)} del ${pago.fechaTexto}`}
      >
        Eliminar
      </Boton>
    </div>
  );

  return (
    <div className="flex flex-col gap-6">
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Dato titulo="Fecha de venta" valor={venta.fechaVentaTexto} />
        <Dato titulo="Total" valor={formatearMxn(venta.precioCentavos)} />
        <Dato titulo="Pagado" valor={formatearMxn(venta.pagadoCentavos)} />
        <Dato
          titulo={venta.saldoCentavos < 0 ? "Pagado de más" : "Saldo pendiente"}
          valor={formatearMxn(Math.abs(venta.saldoCentavos))}
          resaltado={venta.saldoCentavos > 0 ? "pendiente" : venta.saldoCentavos < 0 ? "exceso" : "saldado"}
        />
      </dl>

      <div className="grid gap-6 xl:grid-cols-2">
        <Tarjeta titulo="Precio de la venta">
          <Formulario esquema={esquemaPrecioVenta} accion={ajustarPrecioVenta} mensajeExito="Precio actualizado.">
            <input type="hidden" name="ventaId" value={venta.id} />
            <Campo
              name="precio"
              etiqueta="Precio (MXN)"
              inputMode="decimal"
              defaultValue={centavosAPesos(venta.precioCentavos)}
              ayuda="Ajústalo para aplicar un descuento. La fecha de venta se cambia en el formulario de la invitación."
            />
            <Boton type="submit" textoPendiente="Guardando…" className="sm:self-start">
              Guardar precio
            </Boton>
          </Formulario>
        </Tarjeta>

        <Tarjeta titulo="Registrar pago">
          <FormularioPago
            key={claveAlta}
            ventaId={venta.id}
            fechaInicial={fechaActual}
            alTerminar={() => {
              setClaveAlta((clave) => clave + 1);
              setAviso({ texto: "Pago registrado." });
            }}
          />
        </Tarjeta>
      </div>

      <div aria-live="polite">
        {aviso && (
          <p
            role={aviso.error ? "alert" : "status"}
            className={`rounded-lg px-3 py-2 text-sm ${aviso.error ? "bg-red-50 text-red-800" : "bg-green-50 text-green-800"}`}
          >
            {aviso.texto}
          </p>
        )}
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold text-neutral-900">
          Pagos <span className="font-normal text-neutral-600">({venta.pagos.length})</span>
        </h2>
        <TablaResponsiva
          filas={venta.pagos}
          clave={(pago) => pago.id}
          vacio="Aún no hay pagos registrados."
          tituloTarjeta={(pago) => formatearMxn(pago.montoCentavos)}
          accionesTarjeta={acciones}
          columnas={[
            { titulo: "Fecha", celda: (pago) => <span className="capitalize-first block">{pago.fechaTexto}</span> },
            { titulo: "Monto", celda: (pago) => formatearMxn(pago.montoCentavos), alineacion: "derecha", soloTabla: true },
            { titulo: "Método", celda: (pago) => ETIQUETA_METODO_PAGO[pago.metodo] },
            { titulo: "Nota", celda: (pago) => pago.nota ?? "—" },
            { titulo: "Acciones", celda: acciones, soloTabla: true },
          ]}
        />
      </section>

      <Dialogo abierto={editando !== null} titulo="Editar pago" alCerrar={() => setEditando(null)}>
        {editando && (
          <FormularioPago
            key={editando.id}
            pago={editando}
            fechaInicial={editando.valorFecha}
            alTerminar={() => {
              setEditando(null);
              setAviso({ texto: "Pago actualizado." });
            }}
          />
        )}
      </Dialogo>

      <ModalConfirmacion
        abierto={eliminando !== null}
        titulo="¿Eliminar este pago?"
        textoConfirmar="Eliminar pago"
        peligro
        pendiente={pendienteEliminar}
        alCancelar={() => setEliminando(null)}
        alConfirmar={confirmarEliminar}
      >
        {eliminando && (
          <>
            Pago de <strong>{formatearMxn(eliminando.montoCentavos)}</strong> del {eliminando.fechaTexto}. Se
            recalcularán lo pagado y el saldo. La venta no se elimina.
          </>
        )}
      </ModalConfirmacion>
    </div>
  );
}

/**
 * Registrar (con `ventaId`) o editar (con `pago`). Si el servidor responde EXCEDE_TOTAL, muestra la
 * advertencia y, al aceptarla, reenvía el mismo formulario con `confirmarExceso`.
 */
function FormularioPago({
  ventaId,
  pago,
  fechaInicial,
  alTerminar,
}: {
  ventaId?: string;
  pago?: PagoDeVenta;
  fechaInicial: string;
  alTerminar: () => void;
}) {
  const [advertencia, setAdvertencia] = useState<string | null>(null);
  const confirmarExceso = useRef<HTMLInputElement>(null);

  function reenviarConfirmado() {
    const campo = confirmarExceso.current;
    if (!campo) return;
    campo.value = "on";
    setAdvertencia(null);
    campo.form?.requestSubmit();
  }

  return (
    <Formulario
      esquema={pago ? esquemaEditarPago : esquemaRegistrarPago}
      accion={pago ? editarPago : registrarPago}
      alTerminar={alTerminar}
      alFallar={(resultado) => {
        if (confirmarExceso.current) confirmarExceso.current.value = "";
        const codigo = (resultado.datos as { codigo?: string } | undefined)?.codigo;
        if (codigo === "EXCEDE_TOTAL") setAdvertencia(resultado.error);
      }}
    >
      {pago ? <input type="hidden" name="pagoId" value={pago.id} /> : <input type="hidden" name="ventaId" value={ventaId} />}
      <input ref={confirmarExceso} type="hidden" name="confirmarExceso" defaultValue="" />
      <div className="grid gap-4 md:grid-cols-2">
        <Campo name="fecha" etiqueta="Fecha y hora del pago" type="datetime-local" defaultValue={fechaInicial} />
        <Campo
          name="monto"
          etiqueta="Monto (MXN)"
          inputMode="decimal"
          placeholder="0.00"
          defaultValue={pago?.valorMonto}
        />
        <CampoSelect name="metodo" etiqueta="Método" opciones={OPCIONES_METODO} defaultValue={pago?.metodo ?? "TRANSFERENCIA"} />
        <CampoArea name="nota" etiqueta="Nota (opcional)" rows={2} defaultValue={pago?.nota ?? ""} />
      </div>
      <Boton type="submit" textoPendiente="Guardando…" className="sm:self-start">
        {pago ? "Guardar cambios" : "Registrar pago"}
      </Boton>
      <ModalConfirmacion
        abierto={advertencia !== null}
        titulo="Lo pagado supera el total"
        textoConfirmar={pago ? "Guardar de todos modos" : "Registrar de todos modos"}
        alCancelar={() => setAdvertencia(null)}
        alConfirmar={reenviarConfirmado}
      >
        {advertencia} ¿Quieres continuar?
      </ModalConfirmacion>
    </Formulario>
  );
}

function Tarjeta({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-6">
      <h2 className="mb-4 text-lg font-semibold text-neutral-900">{titulo}</h2>
      {children}
    </div>
  );
}

function Dato({
  titulo,
  valor,
  resaltado,
}: {
  titulo: string;
  valor: string;
  resaltado?: "pendiente" | "saldado" | "exceso";
}) {
  const color =
    resaltado === "pendiente" ? "text-amber-800" : resaltado === "saldado" ? "text-green-800" : resaltado === "exceso" ? "text-red-800" : "text-neutral-900";
  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-4">
      <dt className="text-sm text-neutral-600">{titulo}</dt>
      <dd className={`text-lg font-semibold break-words capitalize-first ${color}`}>{valor}</dd>
    </div>
  );
}
