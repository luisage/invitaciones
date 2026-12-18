"use client";

import { useEffect, useState } from "react";

// Carrusel de fondo de la portada: cambia de imagen cada 5 s con un fundido. Si el usuario
// prefiere menos movimiento, se queda en la primera imagen.

export function CarruselPortada({ imagenes }: { imagenes: { src: string; srcSet: string }[] }) {
  const [actual, setActual] = useState(0);

  useEffect(() => {
    if (imagenes.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const temporizador = window.setInterval(() => setActual((i) => (i + 1) % imagenes.length), 5000);
    return () => window.clearInterval(temporizador);
  }, [imagenes.length]);

  return (
    <div className="absolute inset-0" aria-hidden>
      {imagenes.map((imagen, indice) => (
        // eslint-disable-next-line @next/next/no-img-element -- imágenes de Cloudinary con srcset propio
        <img
          key={imagen.src}
          src={imagen.src}
          srcSet={imagen.srcSet}
          sizes="100vw"
          alt=""
          fetchPriority={indice === 0 ? "high" : "low"}
          loading={indice === 0 ? "eager" : "lazy"}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${indice === actual ? "opacity-100" : "opacity-0"}`}
        />
      ))}
    </div>
  );
}
