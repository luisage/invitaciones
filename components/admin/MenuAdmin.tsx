"use client";

import { useRef } from "react";

// Menú desplegable del administrador en celular y tablet. El layout no se vuelve a montar al
// navegar, así que el <details> seguiría abierto: se cierra al elegir una opción (enlace). "Cerrar
// sesión" no lo necesita: lleva a /login, fuera de este layout.
// Sin JavaScript sigue funcionando como un <details> normal.

export function MenuAdmin({ children }: { children: React.ReactNode }) {
  const menu = useRef<HTMLDetailsElement>(null);

  function cerrarAlElegir(evento: React.MouseEvent<HTMLDivElement>) {
    if (menu.current && (evento.target as HTMLElement).closest("a")) menu.current.open = false;
  }

  return (
    <details ref={menu} className="relative xl:hidden">
      <summary className="flex min-h-11 cursor-pointer list-none items-center rounded-lg border border-neutral-300 px-3 text-base">
        Menú
      </summary>
      <div
        onClick={cerrarAlElegir}
        className="absolute right-0 mt-2 flex w-56 flex-col rounded-xl border border-neutral-200 bg-white p-2 shadow-lg"
      >
        {children}
      </div>
    </details>
  );
}
