import { describe, expect, it } from "vitest";
import { excedeTotal, saldo } from "@/lib/reglas/pagos";

// Advertencia de exceso y saldo (HU-13, data-model.md → Pago.montoCentavos, Venta.precioCentavos).
// Montos en centavos.

describe("excedeTotal", () => {
  const precio = 150_000; // $1,500.00

  describe("al registrar", () => {
    it("no advierte mientras lo pagado no supere el total", () => {
      expect(excedeTotal({ precio, pagado: 100_000, montoNuevo: 50_000 })).toBe(false);
      expect(excedeTotal({ precio, pagado: 0, montoNuevo: 150_000 })).toBe(false);
    });

    it("advierte si pagado + monto supera el total", () => {
      expect(excedeTotal({ precio, pagado: 100_000, montoNuevo: 50_001 })).toBe(true);
    });

    it("con precio $0 cualquier pago advierte", () => {
      expect(excedeTotal({ precio: 0, pagado: 0, montoNuevo: 1 })).toBe(true);
    });
  });

  describe("al editar: pagado − monto anterior + monto nuevo", () => {
    it("subir un pago sin pasar del total no advierte", () => {
      // Pagado 150,000 incluye el pago de 50,000 que se edita → 100,000 + 50,000.
      expect(excedeTotal({ precio, pagado: 150_000, montoAnterior: 50_000, montoNuevo: 50_000 })).toBe(false);
    });

    it("subirlo por encima del total advierte", () => {
      expect(excedeTotal({ precio, pagado: 150_000, montoAnterior: 50_000, montoNuevo: 60_000 })).toBe(true);
    });

    it("bajar un pago nunca advierte de más de lo que ya había", () => {
      expect(excedeTotal({ precio, pagado: 120_000, montoAnterior: 20_000, montoNuevo: 10_000 })).toBe(false);
    });
  });
});

describe("saldo", () => {
  it("es precio − pagado", () => {
    expect(saldo(150_000, 100_000)).toBe(50_000);
    expect(saldo(150_000, 150_000)).toBe(0);
  });

  it("es negativo si se pagó de más", () => {
    expect(saldo(150_000, 160_000)).toBe(-10_000);
  });
});
