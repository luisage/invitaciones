"use client";

import { useEffect, useRef, useState } from "react";

// Música de la invitación (HU-30, research R14). Los navegadores solo permiten sonar después de
// una interacción: se intenta con el primer toque, clic, tecla o desplazamiento; si el navegador
// lo rechaza (p. ej. desplazamiento con rueda en PC), se reintenta en la siguiente interacción.
// Botón flotante para pausar/reanudar; si el invitado la pausa, ya no se reanuda sola.

const EVENTOS = ["pointerdown", "touchend", "keydown", "scroll"] as const;

export function Musica({ url }: { url: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [sonando, setSonando] = useState(false);
  const pausadaPorInvitado = useRef(false);

  useEffect(() => {
    const elemento = audio.current;
    if (!elemento) return;

    const quitar = () => EVENTOS.forEach((evento) => window.removeEventListener(evento, intentar));
    function intentar() {
      if (pausadaPorInvitado.current || !elemento || !elemento.paused) return quitar();
      elemento.play().then(quitar, () => {
        // Sin activación de usuario todavía: se reintenta en la siguiente interacción.
      });
    }

    EVENTOS.forEach((evento) => window.addEventListener(evento, intentar, { passive: true }));
    return quitar;
  }, []);

  function alternar() {
    const elemento = audio.current;
    if (!elemento) return;
    if (elemento.paused) {
      pausadaPorInvitado.current = false;
      elemento.play().catch(() => {});
    } else {
      pausadaPorInvitado.current = true;
      elemento.pause();
    }
  }

  return (
    <>
      <audio
        ref={audio}
        src={url}
        preload="none"
        loop
        onPlay={() => setSonando(true)}
        onPause={() => setSonando(false)}
      />
      <button
        type="button"
        onClick={alternar}
        // El clic en el botón también es una interacción: no debe disparar el intento automático.
        onPointerDown={(evento) => evento.stopPropagation()}
        onTouchEnd={(evento) => evento.stopPropagation()}
        onKeyDown={(evento) => evento.stopPropagation()}
        aria-label={sonando ? "Pausar música" : "Reproducir música"}
        aria-pressed={sonando}
        className="fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 flex size-12 items-center justify-center rounded-full bg-[var(--color-principal)] text-white shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-principal)]"
      >
        {sonando ? (
          <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
            <rect x="6" y="5" width="4" height="14" rx="1" />
            <rect x="14" y="5" width="4" height="14" rx="1" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
            <path d="M9 18V6l10-2v12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
            <circle cx="7" cy="18" r="2.5" />
            <circle cx="17" cy="16" r="2.5" />
          </svg>
        )}
      </button>
    </>
  );
}
