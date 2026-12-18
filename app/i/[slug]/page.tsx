import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Confirmacion, LeyendaVistaPrevia } from "@/components/invitacion/Confirmacion";
import { Invitacion } from "@/components/invitacion/Invitacion";
import { ListaComentarios } from "@/components/invitacion/ListaComentarios";
import { obtenerVistaPrevia } from "@/lib/consultas/invitacion-publica";

// Vista previa (HU-35, research R7): solo el cliente dueño o el administrador. Sin sesión, con
// otro cliente o con un slug inexistente responde 404 sin revelar si existe (proxy.ts da el
// código HTTP real). Igual que el link personalizado —sobre, música y secciones— pero con
// "Familia Ejemplo", confirmación y comentarios deshabilitados. No registra vistas.
// Cache-Control y X-Robots-Tag se fijan en next.config.ts.

export const instant = false;

export const metadata: Metadata = {
  title: "Vista previa",
  robots: { index: false, follow: false },
};

export default async function PaginaVistaPrevia(props: PageProps<"/i/[slug]">) {
  const { slug } = await props.params;
  const invitacion = await obtenerVistaPrevia(slug);
  if (!invitacion) notFound();

  return (
    <Invitacion
      invitacion={invitacion}
      saludo={
        <div className="flex flex-col items-center gap-2">
          <p>
            <strong>Familia Ejemplo</strong>, tienen <strong>2 pases</strong> reservados
          </p>
          <LeyendaVistaPrevia />
          {!invitacion.activa && <p className="text-sm">Esta invitación está inactiva.</p>}
        </div>
      }
      confirmacion={<Confirmacion modo="vista-previa" />}
      comentarios={<ListaComentarios comentarios={invitacion.comentariosAprobados} leyenda={<LeyendaVistaPrevia />} />}
    />
  );
}
