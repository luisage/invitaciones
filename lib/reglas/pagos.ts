// Reglas de ventas y pagos (HU-13, research R16). Montos en centavos. data-model.md →
// Pago.montoCentavos, Venta.precioCentavos. Derivados: pagado = Σ pagos; saldo = precio − pagado.

/**
 * ¿El pago hace que lo pagado supere el total? Al registrar: `pagado + nuevo`; al editar:
 * `pagado − anterior + nuevo`. Si es así, la UI advierte y pide confirmación (no se prohíbe).
 */
export function excedeTotal({
  precio,
  pagado,
  montoNuevo,
  montoAnterior = 0,
}: {
  precio: number;
  pagado: number;
  montoNuevo: number;
  montoAnterior?: number;
}): boolean {
  return pagado - montoAnterior + montoNuevo > precio;
}

/** Positivo: lo que falta por pagar; negativo: lo pagado de más. */
export function saldo(precio: number, pagado: number): number {
  return precio - pagado;
}
