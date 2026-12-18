import { PieInvitacion } from "@/components/invitacion/PieInvitacion";

// "No existe" de la vista previa y del link personalizado (contracts/rutas.md): mismo mensaje
// para slug inexistente, sin sesión u otro cliente, sin revelar si la invitación existe. Termina
// con el pie y su enlace al aviso de privacidad (FR-049).

export default function InvitacionNoEncontrada() {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-neutral-50">
      <main className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-16 text-center">
        <h1 className="text-2xl font-semibold text-neutral-900">Esta invitación no existe o fue retirada</h1>
        <p className="text-neutral-600">Revisa que el link esté completo.</p>
      </main>
      <PieInvitacion />
    </div>
  );
}
