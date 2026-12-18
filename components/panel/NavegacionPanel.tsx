"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Pestañas del panel de una invitación. En celular se desplazan horizontalmente dentro de su
// propio contenedor (sin desborde de la página).

type Enlace = { href: string; etiqueta: string };

export function NavegacionPanel({ enlaces }: { enlaces: Enlace[] }) {
  const ruta = usePathname();
  return (
    <nav aria-label="Secciones de la invitación" className="-mx-4 overflow-x-auto px-4">
      <ul className="flex gap-1 border-b border-neutral-200">
        {enlaces.map((enlace) => {
          const actual = ruta === enlace.href;
          return (
            <li key={enlace.href}>
              <Link
                href={enlace.href}
                aria-current={actual ? "page" : undefined}
                className={`flex min-h-11 items-center border-b-2 px-3 text-base whitespace-nowrap ${
                  actual
                    ? "border-neutral-900 font-medium text-neutral-900"
                    : "border-transparent text-neutral-600 hover:text-neutral-900"
                }`}
              >
                {enlace.etiqueta}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
