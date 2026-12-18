import { z } from "zod";
import { casilla, contrasena, correoOpcional, id, telefono, texto, textoOpcional } from "@/lib/validacion/comunes";

// Inicio de sesión y clientes (HU-02, HU-10). data-model.md → Usuario.usuario,
// Cliente.nombreCompleto, Cliente.telefono, Cliente.correo, Cliente.notas. Contraseñas con el
// esquema único de comunes.ts (RN-16: mínimo 8). Se usan en el navegador y en el servidor.

/** Usuario: minúsculas, sin espacios, 3–40 caracteres [a-z0-9._-]. */
export const usuario = z
  .string({ error: "Este campo es obligatorio." })
  .trim()
  .toLowerCase()
  .min(3, { error: "El usuario debe tener al menos 3 caracteres." })
  .max(40, { error: "Máximo 40 caracteres." })
  .regex(/^[a-z0-9._-]+$/, { error: "Usa solo letras sin acentos, números, punto, guion o guion bajo, sin espacios." });

/** Login: solo se exige que no estén vacíos; el error de credenciales es único (HU-02). */
export const esquemaLogin = z.object({
  usuario: z.string({ error: "Escribe tu usuario." }).trim().toLowerCase().min(1, { error: "Escribe tu usuario." }),
  contrasena: z.string({ error: "Escribe tu contraseña." }).min(1, { error: "Escribe tu contraseña." }),
  siguiente: z.string().optional(),
});

const datosCliente = {
  nombreCompleto: texto(2, 120),
  telefono,
  correo: correoOpcional,
  notas: textoOpcional(1000),
};

export const esquemaCrearCliente = z.object({ ...datosCliente, usuario, contrasena });

export const esquemaEditarCliente = z.object({ clienteId: id, ...datosCliente });

export const esquemaResetearContrasena = z.object({ clienteId: id, nueva: contrasena });

export const esquemaEstadoCliente = z.object({ clienteId: id, activo: casilla });

/**
 * Cambio de contraseña del cliente (HU-28): la actual y la nueva (RN-16, ≥ 8, esquema único de
 * comunes.ts). `confirmar` evita errores de dedo; la nueva debe ser distinta de la actual.
 */
export const esquemaCambiarContrasena = z
  .object({
    actual: z.string({ error: "Escribe tu contraseña actual." }).min(1, { error: "Escribe tu contraseña actual." }),
    nueva: contrasena,
    confirmar: z.string({ error: "Repite la contraseña nueva." }).min(1, { error: "Repite la contraseña nueva." }),
  })
  .superRefine((datos, contexto) => {
    if (datos.confirmar && datos.nueva !== datos.confirmar) {
      contexto.addIssue({ code: "custom", path: ["confirmar"], message: "Las contraseñas no coinciden." });
    }
    if (datos.actual && datos.nueva === datos.actual) {
      contexto.addIssue({ code: "custom", path: ["nueva"], message: "La contraseña nueva debe ser distinta de la actual." });
    }
  });
