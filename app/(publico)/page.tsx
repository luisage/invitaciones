import type { Metadata } from "next";
import { Contacto } from "@/components/publico/Contacto";
import { EncabezadoPublico } from "@/components/publico/EncabezadoPublico";
import { Hero } from "@/components/publico/Hero";
import { PiePagina } from "@/components/publico/PiePagina";
import { Resenas } from "@/components/publico/Resenas";
import { Trabajos } from "@/components/publico/Trabajos";
import { anioActual, obtenerPaginaPublica } from "@/lib/consultas/publico";
import { NOMBRE_NEGOCIO } from "@/lib/negocio";

export const metadata: Metadata = {
  title: { absolute: `${NOMBRE_NEGOCIO} · Invitaciones digitales para tu evento` },
  description: "Invitaciones digitales para bodas, XV años, bautizos y más, con confirmación de asistencia y envío por WhatsApp.",
};

// Página pública del negocio (HU-01): hero, trabajos realizados, reseñas publicadas, contacto y
// pie. Los datos están en caché (lib/consultas/publico.ts) y se invalidan cuando el admin cambia
// el hero, los trabajos o las reseñas.

export default async function PaginaPublica() {
  const [pagina, anio] = await Promise.all([obtenerPaginaPublica(), anioActual()]);
  return (
    <div className="flex min-h-full flex-1 flex-col bg-white">
      <EncabezadoPublico />
      <main className="flex flex-col">
        <Hero {...pagina.hero} />
        <Trabajos trabajos={pagina.trabajos} />
        <Resenas resenas={pagina.resenas} />
        <Contacto />
      </main>
      <PiePagina anio={anio} />
    </div>
  );
}
