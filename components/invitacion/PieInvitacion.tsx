import Link from "next/link";
import { NOMBRE_NEGOCIO, RUTA_AVISO_PRIVACIDAD } from "@/lib/negocio";

// Pie de toda vista de la invitación (personalizada, vista previa, inactiva y "no existe") con
// enlace al aviso de privacidad (FR-049, principio VIII).

export function PieInvitacion() {
  return (
    <footer className="mt-auto w-full border-t border-black/10 px-5 py-6 text-center text-sm text-neutral-600">
      <p>
        Invitación digital por {NOMBRE_NEGOCIO} ·{" "}
        <Link href={RUTA_AVISO_PRIVACIDAD} className="underline underline-offset-4 hover:text-neutral-900">
          Aviso de privacidad
        </Link>
      </p>
    </footer>
  );
}
