"use client";

import { useState } from "react";
import { Boton } from "@/components/ui/Boton";
import { Campo, CampoArea, CampoSelect } from "@/components/ui/Campo";
import { Formulario } from "@/components/ui/Formulario";
import { enviarContacto } from "@/lib/acciones/contacto";
import { ETIQUETA_TIPO_EVENTO } from "@/lib/etiquetas";
import { enlaceWhatsappNegocio, WHATSAPP_NEGOCIO } from "@/lib/negocio";
import { esquemaContacto } from "@/lib/validacion/contacto";

// Contacto (HU-01): botón de WhatsApp y formulario (nombre, teléfono, correo, tipo de evento,
// mensaje). Valida en el navegador y en el servidor con el mismo esquema (principio V).

const OPCIONES_EVENTO = [
  { valor: "", etiqueta: "Elige una opción" },
  ...Object.entries(ETIQUETA_TIPO_EVENTO).map(([valor, etiqueta]) => ({ valor, etiqueta })),
];

function telefonoLegible(telefono: string): string {
  return `${telefono.slice(0, 3)} ${telefono.slice(3, 6)} ${telefono.slice(6)}`;
}

export function Contacto() {
  const [enviado, setEnviado] = useState(false);
  const [clave, setClave] = useState(0);

  return (
    <section id="contacto" aria-labelledby="titulo-contacto" className="bg-white px-4 py-16">
      <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1fr_1.4fr]">
        <div className="flex flex-col gap-4">
          <h2 id="titulo-contacto" className="text-3xl font-semibold text-neutral-900">
            Contacto
          </h2>
          <p className="text-lg text-neutral-700">
            Cuéntanos de tu evento y te enviamos opciones y precios. La forma más rápida es por WhatsApp.
          </p>
          <a
            href={enlaceWhatsappNegocio("Hola, me interesa una invitación digital.")}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-full bg-green-700 px-6 text-base font-medium text-white hover:bg-green-800"
          >
            WhatsApp: {telefonoLegible(WHATSAPP_NEGOCIO)}
          </a>
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4 sm:p-6">
          {enviado ? (
            <div role="status" className="flex flex-col items-start gap-3">
              <p className="text-lg font-medium text-green-800">¡Gracias! Recibimos tu mensaje y te contactaremos pronto.</p>
              <Boton
                variante="secundario"
                onClick={() => {
                  setEnviado(false);
                  setClave((c) => c + 1);
                }}
              >
                Enviar otro mensaje
              </Boton>
            </div>
          ) : (
            <Formulario key={clave} esquema={esquemaContacto} accion={enviarContacto} alTerminar={() => setEnviado(true)}>
              <div className="grid gap-4 md:grid-cols-2">
                <Campo name="nombre" etiqueta="Nombre" autoComplete="name" />
                <Campo name="telefono" etiqueta="Teléfono" type="tel" inputMode="numeric" autoComplete="tel-national" ayuda="10 dígitos" />
                <Campo name="correo" etiqueta="Correo (opcional)" type="email" autoComplete="email" />
                <CampoSelect name="tipoEvento" etiqueta="Tipo de evento" opciones={OPCIONES_EVENTO} defaultValue="" />
              </div>
              <CampoArea name="mensaje" etiqueta="Mensaje" rows={4} maxLength={1000} />
              {/* Campo trampa para bots: oculto para las personas y los lectores de pantalla. */}
              <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
                <label>
                  Sitio web
                  <input type="text" name="sitio" tabIndex={-1} autoComplete="off" defaultValue="" />
                </label>
              </div>
              <Boton type="submit" textoPendiente="Enviando…" className="sm:self-start">
                Enviar mensaje
              </Boton>
            </Formulario>
          )}
        </div>
      </div>
    </section>
  );
}
