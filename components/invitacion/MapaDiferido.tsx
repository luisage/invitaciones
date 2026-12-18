"use client";

import { useEffect, useRef, useState } from "react";

// Mapa de Google embebido que se carga solo cuando el invitado se acerca a él (research R12, R20).
// El `loading="lazy"` del navegador empieza a descargarlo muy lejos de la vista; el mapa trae
// ~500 KB de JavaScript que, en celular con red lenta, compiten con la portada.

export function MapaDiferido({ src, titulo }: { src: string; titulo: string }) {
  const contenedor = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const elemento = contenedor.current;
    if (!elemento) return;
    const observador = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((entrada) => entrada.isIntersecting)) {
          setVisible(true);
          observador.disconnect();
        }
      },
      { rootMargin: "300px 0px" },
    );
    observador.observe(elemento);
    return () => observador.disconnect();
  }, []);

  return (
    <div ref={contenedor} className="aspect-[4/3] w-full overflow-hidden rounded-2xl bg-black/5 md:aspect-video">
      {visible && (
        <iframe title={titulo} src={src} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="h-full w-full border-0" />
      )}
    </div>
  );
}
