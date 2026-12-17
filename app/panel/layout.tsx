import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { BotonCerrarSesion } from "@/components/BotonCerrarSesion";
import { paraPagina, requireSesion } from "@/lib/auth/dal";
import { NOMBRE_NEGOCIO } from "@/lib/negocio";

// Layout del panel: acepta sesión de CLIENTE o ADMIN (HU-16). La pertenencia a cada invitación
// se verifica después, en cada página, con requireAccesoInvitacion (RN-08).

export default function LayoutPanel({ children }: LayoutProps<"/panel">) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-neutral-50">
      <header className="sticky top-0 z-10 border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-2">
          <Link href="/panel" className="font-semibold text-neutral-900">
            {NOMBRE_NEGOCIO}
          </Link>
          <Suspense fallback={null}>
            <MenuSesion />
          </Suspense>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
        <Suspense fallback={<p className="text-neutral-600">Cargando…</p>}>
          <ConSesion>{children}</ConSesion>
        </Suspense>
      </main>
    </div>
  );
}

async function ConSesion({ children }: { children: ReactNode }) {
  await paraPagina(requireSesion());
  return children;
}

async function MenuSesion() {
  const sesion = await paraPagina(requireSesion());
  return (
    <div className="flex items-center gap-1">
      {sesion.rol === "ADMIN" ? (
        <Link
          href="/admin/clientes"
          className="flex min-h-11 items-center rounded-lg px-3 text-base text-neutral-700 hover:bg-neutral-100"
        >
          Volver a administración
        </Link>
      ) : (
        <Link
          href="/panel/cuenta"
          className="flex min-h-11 items-center rounded-lg px-3 text-base text-neutral-700 hover:bg-neutral-100"
        >
          Mi cuenta
        </Link>
      )}
      <BotonCerrarSesion />
    </div>
  );
}
