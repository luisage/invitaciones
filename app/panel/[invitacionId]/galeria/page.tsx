import type { Metadata } from "next";
import { Suspense } from "react";
import { GaleriaCliente } from "@/components/panel/GaleriaCliente";
import { paraPagina } from "@/lib/auth/dal";
import { obtenerGaleria } from "@/lib/consultas/galeria";

export const metadata: Metadata = { title: "Galería" };

// HU-26: el cliente agrega y elimina imágenes de la galería (máx. 30, 10 MB, JPG/PNG/WEBP/HEIC).
// Subida directa a Cloudinary (principio III); el servidor solo firma y verifica.

type Props = PageProps<"/panel/[invitacionId]/galeria">;

export default function PaginaGaleria({ params }: Props) {
  return (
    <Suspense fallback={<p className="text-neutral-600">Cargando galería…</p>}>
      <Galeria params={params} />
    </Suspense>
  );
}

async function Galeria({ params }: Pick<Props, "params">) {
  const { invitacionId } = await params;
  const galeria = await paraPagina(obtenerGaleria(invitacionId));
  return <GaleriaCliente {...galeria} />;
}
