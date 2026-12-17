import { Suspense } from "react";
import Link from "next/link";
import { BotonCerrarSesion } from "@/components/BotonCerrarSesion";
import { paraPagina, requireAdmin } from "@/lib/auth/dal";
import { NOMBRE_NEGOCIO } from "@/lib/negocio";

// Layout del administrador (HU-10…HU-16). La navegación es estática; el contenido se protege con
// requireAdmin dentro de <Suspense> (Cache Components) y cada página/acción vuelve a verificar.

const ENLACES = [
  { href: "/admin", texto: "Reportes" },
  { href: "/admin/clientes", texto: "Clientes" },
  { href: "/admin/invitaciones", texto: "Invitaciones" },
  { href: "/admin/resenas", texto: "Reseñas" },
  { href: "/admin/trabajos", texto: "Trabajos" },
  { href: "/admin/mensajes", texto: "Mensajes" },
  { href: "/admin/ajustes", texto: "Ajustes" },
] as const;

function Navegacion({ className }: { className: string }) {
  return (
    <nav aria-label="Administración" className={className}>
      {ENLACES.map((enlace) => (
        <Link
          key={enlace.href}
          href={enlace.href}
          className="flex min-h-11 items-center rounded-lg px-3 text-base text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900"
        >
          {enlace.texto}
        </Link>
      ))}
    </nav>
  );
}

export default function LayoutAdmin({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-neutral-50">
      <header className="sticky top-0 z-10 border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2">
          <Link href="/admin" className="font-semibold text-neutral-900">
            {NOMBRE_NEGOCIO} · Admin
          </Link>
          <div className="hidden items-center gap-1 xl:flex">
            <Navegacion className="flex items-center gap-1" />
            <BotonCerrarSesion />
          </div>
          {/* Celular y tablet: menú desplegable */}
          <details className="relative xl:hidden">
            <summary className="flex min-h-11 cursor-pointer list-none items-center rounded-lg border border-neutral-300 px-3 text-base">
              Menú
            </summary>
            <div className="absolute right-0 mt-2 flex w-56 flex-col rounded-xl border border-neutral-200 bg-white p-2 shadow-lg">
              <Navegacion className="flex flex-col" />
              <BotonCerrarSesion className="w-full text-left" />
            </div>
          </details>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        <Suspense fallback={<p className="text-neutral-600">Cargando…</p>}>
          <SoloAdmin>{children}</SoloAdmin>
        </Suspense>
      </main>
    </div>
  );
}

async function SoloAdmin({ children }: { children: React.ReactNode }) {
  await paraPagina(requireAdmin());
  return children;
}
