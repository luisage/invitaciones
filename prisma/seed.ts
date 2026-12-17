// Semilla inicial (research R18): crea el administrador desde ADMIN_USUARIO / ADMIN_CONTRASENA y
// la fila única de Ajustes. Es idempotente: si ya existen, no los modifica.
// Uso: `npx prisma db seed` (en producción, una sola vez y manualmente).

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../lib/generated/prisma/client";
import { hashearContrasena } from "../lib/auth/contrasenas";

// PROVISIONAL: precio base inicial; el administrador lo define en Ajustes (HU-13).
const PRECIO_BASE_INICIAL_CENTAVOS = 0;

function requerida(nombre: string): string {
  const valor = process.env[nombre]?.trim();
  if (!valor) {
    throw new Error(`Falta la variable de entorno ${nombre} (revisa .env).`);
  }
  return valor;
}

async function main() {
  const usuario = requerida("ADMIN_USUARIO").toLowerCase();
  const contrasena = requerida("ADMIN_CONTRASENA");

  if (!/^[a-z0-9._-]{3,40}$/.test(usuario)) {
    throw new Error("ADMIN_USUARIO debe tener 3–40 caracteres: letras minúsculas, números, punto, guion o guion bajo.");
  }
  // RN-16: toda contraseña tiene al menos 8 caracteres.
  if (contrasena.length < 8) {
    throw new Error("ADMIN_CONTRASENA debe tener al menos 8 caracteres (RN-16).");
  }

  const db = new PrismaClient({
    adapter: new PrismaPg({ connectionString: requerida("DATABASE_URL") }),
  });

  try {
    const existente = await db.usuario.findUnique({ where: { usuario } });
    if (existente) {
      console.log(`El administrador "${usuario}" ya existe; no se modificó.`);
    } else {
      await db.usuario.create({
        data: { usuario, hashContrasena: await hashearContrasena(contrasena), rol: "ADMIN" },
      });
      console.log(`Administrador "${usuario}" creado.`);
    }

    await db.ajustes.upsert({
      where: { id: 1 },
      update: {},
      create: { id: 1, precioBaseCentavos: PRECIO_BASE_INICIAL_CENTAVOS },
    });
    console.log("Ajustes iniciales listos.");
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
