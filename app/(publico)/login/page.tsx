import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { FormularioLogin } from "@/components/publico/FormularioLogin";
import { getSesion } from "@/lib/auth/dal";
import { NOMBRE_NEGOCIO } from "@/lib/negocio";

export const metadata: Metadata = { title: "Iniciar sesión" };

// HU-02: usuario + contraseña; redirige a /admin o /panel según el rol.

export default function PaginaLogin(props: PageProps<"/login">) {
  return (
    <main className="flex flex-1 items-center justify-center bg-neutral-50 px-4 py-10">
      <div className="w-full max-w-sm rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
        <p className="text-sm text-neutral-600">{NOMBRE_NEGOCIO}</p>
        <h1 className="mb-6 text-2xl font-semibold text-neutral-900">Iniciar sesión</h1>
        <Suspense fallback={<p className="text-neutral-600">Cargando…</p>}>
          <ContenidoLogin searchParams={props.searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function ContenidoLogin({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  // Con sesión abierta no tiene caso volver a iniciarla.
  const sesion = await getSesion();
  if (sesion) redirect(sesion.rol === "ADMIN" ? "/admin" : "/panel");

  const { siguiente } = await searchParams;
  return <FormularioLogin siguiente={typeof siguiente === "string" ? siguiente : undefined} />;
}
