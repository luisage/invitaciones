import type { Metadata } from "next";
import type { ReactNode } from "react";
import { EncabezadoPublico } from "@/components/publico/EncabezadoPublico";
import { PiePagina } from "@/components/publico/PiePagina";
import { anioActual } from "@/lib/consultas/publico";
import { NOMBRE_NEGOCIO, WHATSAPP_NEGOCIO } from "@/lib/negocio";

export const metadata: Metadata = { title: "Aviso de privacidad" };

// Aviso de privacidad (principio VIII, FR-049): enlazado desde el pie de la página pública y de
// toda vista de la invitación. PROVISIONAL: texto base que el negocio debe revisar (de preferencia
// con asesoría legal) y completar con su razón social y domicilio antes de publicar (T128).

const ULTIMA_ACTUALIZACION = "17 de diciembre de 2026";

function Apartado({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-xl font-semibold text-neutral-900">{titulo}</h2>
      {children}
    </section>
  );
}

export default async function AvisoDePrivacidad() {
  const anio = await anioActual();
  return (
    <div className="flex min-h-full flex-1 flex-col bg-white">
      <EncabezadoPublico />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10 text-base leading-relaxed text-neutral-800">
        <div>
          <h1 className="text-3xl font-semibold text-neutral-900">Aviso de privacidad</h1>
          <p className="text-sm text-neutral-600">Última actualización: {ULTIMA_ACTUALIZACION}</p>
        </div>

        <Apartado titulo="Responsable">
          <p>
            {NOMBRE_NEGOCIO} es responsable del tratamiento de los datos personales que se recaban a través de este sitio y
            de las invitaciones digitales que ofrece. Contacto: WhatsApp {WHATSAPP_NEGOCIO}.
          </p>
        </Apartado>

        <Apartado titulo="Datos que recabamos">
          <ul className="list-disc space-y-1 pl-6">
            <li>
              <strong>De nuestros clientes</strong> (quienes contratan una invitación): nombre, teléfono, correo electrónico
              y los datos del evento.
            </li>
            <li>
              <strong>De los invitados</strong>, que el cliente registra: nombre o nombre de la familia, número de pases,
              teléfono (opcional) y notas internas del cliente.
            </li>
            <li>
              <strong>Al confirmar asistencia</strong>: la respuesta, el número de pases y el comentario opcional del
              invitado, así como las fechas de apertura del link.
            </li>
            <li>
              <strong>Del formulario de contacto</strong>: nombre, teléfono, correo (opcional), tipo de evento y mensaje.
            </li>
          </ul>
          <p>No recabamos datos personales sensibles.</p>
        </Apartado>

        <Apartado titulo="Para qué usamos los datos">
          <ul className="list-disc space-y-1 pl-6">
            <li>Crear y mostrar la invitación digital y su link personalizado.</li>
            <li>Registrar la confirmación de asistencia y mostrarle al cliente el resumen de sus invitados.</li>
            <li>Atender solicitudes de información y dar seguimiento a la contratación.</li>
          </ul>
          <p>
            No vendemos ni compartimos los datos con terceros para fines comerciales. Usamos proveedores de infraestructura
            (alojamiento del sitio, base de datos y almacenamiento de imágenes) que los tratan solo para prestar el
            servicio.
          </p>
        </Apartado>

        <Apartado titulo="Qué ve cada persona">
          <p>
            La invitación que recibe un invitado muestra solo los datos del evento, su propio nombre y sus pases. Nunca
            muestra teléfonos, notas ni datos de otros invitados. Los comentarios de los invitados solo aparecen en la
            invitación si el cliente los aprueba.
          </p>
        </Apartado>

        <Apartado titulo="Derechos ARCO">
          <p>
            Puedes solicitar el acceso, rectificación, cancelación u oposición al tratamiento de tus datos (derechos ARCO),
            o revocar tu consentimiento, escribiéndonos por WhatsApp al {WHATSAPP_NEGOCIO}. Si eres invitado, también puedes
            pedirle al anfitrión del evento que elimine tu registro.
          </p>
        </Apartado>

        <Apartado titulo="Cookies">
          <p>
            Usamos cookies técnicas: una para mantener la sesión de clientes y administradores, y otra anónima para contar
            las aperturas de una invitación sin duplicar recargas. No usamos cookies de publicidad.
          </p>
        </Apartado>

        <Apartado titulo="Cambios a este aviso">
          <p>Cualquier cambio se publicará en esta misma página, con su fecha de actualización.</p>
        </Apartado>
      </main>
      <PiePagina anio={anio} />
    </div>
  );
}
