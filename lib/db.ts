import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/lib/generated/prisma/client";
import { entorno, esProduccion } from "@/lib/entorno";

// Cliente único de Prisma. El mismo adaptador sirve para PostgreSQL local y para Prisma Postgres
// en Vercel; no hay ramas por entorno (research R18).

function crearCliente() {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: entorno.DATABASE_URL }) });
}

// En desarrollo, la recarga en caliente re-evalúa los módulos; se reutiliza la instancia para no
// abrir un pool de conexiones nuevo en cada cambio.
const globalConPrisma = globalThis as typeof globalThis & { prisma?: PrismaClient };

export const db = globalConPrisma.prisma ?? crearCliente();

if (!esProduccion) {
  globalConPrisma.prisma = db;
}
