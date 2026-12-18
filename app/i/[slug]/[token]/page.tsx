import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Confirmacion } from "@/components/invitacion/Confirmacion";
import { Invitacion } from "@/components/invitacion/Invitacion";
import { ListaComentarios } from "@/components/invitacion/ListaComentarios";
import { PieInvitacion } from "@/components/invitacion/PieInvitacion";
import { RegistroVista } from "@/components/invitacion/RegistroVista";
import { obtenerInvitacionPorToken } from "@/lib/consultas/invitacion-publica";
import { formatearDia } from "@/lib/fechas";
import { MENSAJE_CIERRE, puedeConfirmar } from "@/lib/reglas/confirmacion";

// Link personalizado del invitado (HU-30–32, contracts/rutas.md → "Estados de /i/[slug]/[token]"):
//   no existe (slug/token inexistente o de otra invitación) → 404 (proxy.ts da el código real)
//   inactiva → "Esta invitación ya no está disponible" + festejados
//   activa y abierta → invitación completa con confirmación editable
//   activa y cerrada → respuesta actual o "No confirmaste a tiempo", sin edición
// Todos los estados terminan con el pie y su enlace al aviso de privacidad (FR-049).

export const instant = false;

export const metadata: Metadata = {
  title: "Invitación",
  robots: { index: false, follow: false },
};

export default async function PaginaInvitado(props: PageProps<"/i/[slug]/[token]">) {
  const { slug, token } = await props.params;
  await connection();
  const ahora = new Date();
  const datos = await obtenerInvitacionPorToken(slug, token, ahora);
  if (!datos) notFound();
  const { invitacion, invitado } = datos;

  if (!invitacion.activa) {
    return (
      <div className="flex min-h-full flex-1 flex-col bg-neutral-50">
        <main className="flex flex-1 flex-col items-center justify-center gap-3 px-6 py-16 text-center">
          <p className="text-2xl font-semibold text-neutral-900">{invitacion.festejados}</p>
          <h1 className="text-lg text-neutral-700">Esta invitación ya no está disponible</h1>
        </main>
        <PieInvitacion />
      </div>
    );
  }

  const estado = puedeConfirmar(
    {
      activa: invitacion.activa,
      secConfirmacion: invitacion.secciones.confirmacion,
      fechaLimiteConfirmacion: invitacion.fechaLimiteConfirmacion,
    },
    ahora,
  );
  const respuesta = invitado.confirmacion;

  return (
    <>
      {/* HU-34: solo el link personalizado (y solo con la invitación activa) registra vistas. */}
      <RegistroVista token={invitado.token} />
      <Invitacion
        invitacion={invitacion}
        saludo={
          <p>
            <strong>{invitado.nombre}</strong>, tienen{" "}
            <strong>
              {invitado.pases} {invitado.pases === 1 ? "pase" : "pases"}
            </strong>{" "}
            {invitado.pases === 1 ? "reservado" : "reservados"}
          </p>
        }
        confirmacion={
          estado.ok ? (
            <Confirmacion
              modo="abierta"
              token={invitado.token}
              nombre={invitado.nombre}
              asignados={invitado.pases}
              respuesta={respuesta}
              fechaLimite={formatearDia(invitacion.fechaLimiteConfirmacion)}
              comentariosVisibles={invitacion.secciones.comentarios}
            />
          ) : (
            <Confirmacion modo="cerrada" nombre={invitado.nombre} respuesta={respuesta} mensaje={MENSAJE_CIERRE[estado.motivo]} />
          )
        }
        comentarios={<ListaComentarios comentarios={invitacion.comentariosAprobados} />}
      />
    </>
  );
}
