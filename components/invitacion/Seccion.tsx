import type { ReactNode } from "react";

// Contenedor común de cada sección de la invitación. Los títulos usan la tipografía y el color
// principal elegidos (variables CSS definidas en el contenedor de la invitación).

export function Seccion({
  titulo,
  children,
  id,
  className = "",
}: {
  titulo?: string;
  children: ReactNode;
  id?: string;
  className?: string;
}) {
  return (
    <section id={id} className={`mx-auto flex w-full max-w-2xl flex-col items-center gap-4 px-5 py-10 text-center md:py-14 ${className}`}>
      {titulo && (
        <h2 className="titulo-invitacion text-3xl text-[var(--color-principal)] md:text-4xl">{titulo}</h2>
      )}
      {children}
    </section>
  );
}

const ESTILO_BOTON =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[var(--color-principal)] px-5 py-2 text-base font-medium text-[var(--color-principal)] transition-colors hover:bg-[var(--color-principal)] hover:text-white";

export function EnlaceBoton({ href, children, externo = true }: { href: string; children: ReactNode; externo?: boolean }) {
  return (
    <a href={href} className={ESTILO_BOTON} {...(externo ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      {children}
    </a>
  );
}
