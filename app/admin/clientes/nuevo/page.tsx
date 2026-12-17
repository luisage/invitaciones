import type { Metadata } from "next";
import Link from "next/link";
import { FormularioNuevoCliente } from "@/components/admin/FormulariosCliente";

export const metadata: Metadata = { title: "Nuevo cliente" };

// HU-10: alta de cliente con usuario y contraseña inicial (RN-16).

export default function PaginaNuevoCliente() {
  return (
    <section className="flex max-w-xl flex-col gap-4">
      <Link href="/admin/clientes" className="text-sm text-neutral-700 underline-offset-4 hover:underline">
        ← Clientes
      </Link>
      <h1 className="text-2xl font-semibold text-neutral-900">Nuevo cliente</h1>
      <FormularioNuevoCliente />
    </section>
  );
}
