import { z } from "zod";
import { casilla, fechaHora, id, montoPesos, montoPesosPositivo, textoOpcional } from "@/lib/validacion/comunes";

// Ventas, pagos y precio base (HU-13). data-model.md → Venta.precioCentavos (≥ 0),
// Pago.fecha (fecha y hora de CDMX), Pago.montoCentavos (> 0), Pago.metodo, Pago.nota (≤ 300),
// Ajustes.precioBaseCentavos (≥ 0). Los montos se capturan en pesos y se guardan en centavos.

export const METODOS_PAGO = ["EFECTIVO", "TRANSFERENCIA", "OTRO"] as const;

export const ETIQUETA_METODO_PAGO: Record<(typeof METODOS_PAGO)[number], string> = {
  EFECTIVO: "Efectivo",
  TRANSFERENCIA: "Transferencia",
  OTRO: "Otro",
};

export const esquemaPrecioVenta = z.object({
  ventaId: id,
  precio: montoPesos,
});

const camposPago = {
  fecha: fechaHora,
  monto: montoPesosPositivo,
  metodo: z.enum(METODOS_PAGO, { error: "Elige el método de pago." }),
  nota: textoOpcional(300),
  /** El admin ya vio la advertencia de que lo pagado supera el total y la aceptó. */
  confirmarExceso: casilla,
};

export const esquemaRegistrarPago = z.object({ ventaId: id, ...camposPago });

export const esquemaEditarPago = z.object({ pagoId: id, ...camposPago });

export const esquemaEliminarPago = z.object({ pagoId: id });

export const esquemaPrecioBase = z.object({ precio: montoPesos });
