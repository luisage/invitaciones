import type { Metadata } from "next";
import { Suspense } from "react";
import { FormularioPrecioBase } from "@/components/admin/FormularioPrecioBase";
import { HeroAjustes } from "@/components/admin/HeroAjustes";
import { obtenerHero } from "@/lib/consultas/publico-admin";
import { obtenerPrecioBase } from "@/lib/consultas/ventas";
import { centavosAPesos } from "@/lib/dinero";
import { paraPagina } from "@/lib/auth/dal";

export const metadata: Metadata = { title: "Ajustes" };

// Ajustes generales: precio base de las invitaciones (HU-13) y video/imagen del hero de la
// página pública (HU-01).

export default function PaginaAjustes() {
  return (
    <section className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-neutral-900">Ajustes</h1>
      <div className="max-w-xl rounded-2xl border border-neutral-200 bg-white p-4 sm:p-6">
        <h2 className="mb-1 text-lg font-semibold text-neutral-900">Precio base</h2>
        <p className="mb-4 text-neutral-700">
          Precio con el que se crea la venta de cada invitación nueva. Cambiarlo no modifica las ventas que ya existen.
        </p>
        <Suspense fallback={<p className="text-neutral-600">Cargando…</p>}>
          <PrecioBase />
        </Suspense>
      </div>
      <div className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-6">
        <h2 className="mb-1 text-lg font-semibold text-neutral-900">Portada de la página pública</h2>
        <p className="mb-4 text-neutral-700">
          Se muestra el video; si no hay video, la imagen. Al subir uno nuevo, el anterior se borra.
        </p>
        <Suspense fallback={<p className="text-neutral-600">Cargando…</p>}>
          <Hero />
        </Suspense>
      </div>
    </section>
  );
}

async function Hero() {
  const hero = await paraPagina(obtenerHero());
  return <HeroAjustes {...hero} />;
}

async function PrecioBase() {
  const precio = await paraPagina(obtenerPrecioBase());
  return <FormularioPrecioBase precio={centavosAPesos(precio)} />;
}
