import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@/generated/prisma/client";

function makeClient() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL não configurada");
  // O driver mariadb usa o esquema mariadb://; aceitamos também mysql:// (o mesmo usado pelo Prisma CLI).
  const adapter = new PrismaMariaDb(url.replace(/^mysql:\/\//, "mariadb://"));
  return new PrismaClient({ adapter });
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function client(): PrismaClient {
  globalForPrisma.prisma ??= makeClient();
  return globalForPrisma.prisma;
}

/**
 * Cliente do banco, criado só no primeiro uso. Assim o `next build`
 * (que carrega os módulos sem banco disponível) não precisa de DATABASE_URL.
 */
export const db = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const c = client();
    const value = Reflect.get(c, prop, c);
    return typeof value === "function" ? value.bind(c) : value;
  },
});
