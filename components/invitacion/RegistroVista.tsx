"use client";

import { useEffect, useRef } from "react";
import { registrarVista } from "@/lib/acciones/vistas";

// Registra la apertura del link personalizado al montar (HU-34, research R8). Solo se monta en
// /i/[slug]/[token]: la vista previa nunca cuenta. No muestra nada.

export function RegistroVista({ token }: { token: string }) {
  const enviada = useRef(false);

  useEffect(() => {
    // En desarrollo React monta dos veces; una sola llamada por carga de página.
    if (enviada.current) return;
    enviada.current = true;
    registrarVista({ token }).catch(() => {
      // Una vista no registrada no debe afectar al invitado.
    });
  }, [token]);

  return null;
}
