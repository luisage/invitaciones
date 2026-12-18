"use client";

import { Boton } from "@/components/ui/Boton";
import { Campo } from "@/components/ui/Campo";
import { Formulario } from "@/components/ui/Formulario";
import { guardarPrecioBase } from "@/lib/acciones/ajustes";
import { esquemaPrecioBase } from "@/lib/validacion/ventas";

// Precio base de las invitaciones (HU-13). Valida en el navegador y en el servidor con el mismo
// esquema (principio V).

export function FormularioPrecioBase({ precio }: { precio: string }) {
  return (
    <Formulario esquema={esquemaPrecioBase} accion={guardarPrecioBase} mensajeExito="Precio base guardado.">
      <Campo name="precio" etiqueta="Precio base (MXN)" inputMode="decimal" defaultValue={precio} />
      <Boton type="submit" textoPendiente="Guardando…" className="sm:self-start">
        Guardar precio base
      </Boton>
    </Formulario>
  );
}
