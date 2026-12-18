import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { FormularioCambiarContrasena } from "@/components/panel/FormularioCambiarContrasena";
import { paraPagina, requireCliente } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Mi cuenta" };

// HU-28: el cliente cambia su contraseña (la actual y una nueva de al menos 8 caracteres). Solo
// clientes: el administrador cambia contraseñas de clientes desde su ficha (HU-10).

export default function PaginaCuenta() {
  return (
    <section className="flex max-w-xl flex-col gap-4">
      <Link href="/panel" className="text-sm text-neutral-700 underline-offset-4 hover:underline">
        ← Mis invitaciones
      </Link>
      <h1 className="text-2xl font-semibold text-neutral-900">Mi cuenta</h1>
      <Suspense fallback={<p className="text-neutral-600">Cargando…</p>}>
        <Cuenta />
      </Suspense>
    </section>
  );
}

async function Cuenta() {
  const sesion = await paraPagina(requireCliente());
  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-4 sm:p-6">
      <p className="text-neutral-700">
        Usuario: <strong className="text-neutral-900">{sesion.usuario}</strong>
      </p>
      <h2 className="text-lg font-semibold text-neutral-900">Cambiar contraseña</h2>
      <FormularioCambiarContrasena />
    </div>
  );
}
