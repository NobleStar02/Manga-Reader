import { PrismaClient } from '@prisma/client';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';

// Setup global Prisma Client singleton for hot reloading in development
declare global {
  var prismaGlobal: PrismaClient | undefined;
}

const getPrismaClient = () => {
  const adapter = new PrismaBetterSqlite3({ 
    url: "file:./dev.db" 
  });
  return new PrismaClient({ adapter });
};

export const prisma = globalThis.prismaGlobal ?? getPrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalThis.prismaGlobal = prisma;
}
