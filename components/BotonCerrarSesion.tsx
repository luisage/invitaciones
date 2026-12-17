import { cerrarSesion } from "@/lib/acciones/sesion";

export function BotonCerrarSesion({ className = "" }: { className?: string }) {
  return (
    <form action={cerrarSesion}>
      <button
        type="submit"
        className={`min-h-11 rounded-lg px-3 py-2 text-base text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900 ${className}`}
      >
        Cerrar sesión
      </button>
    </form>
  );
}
