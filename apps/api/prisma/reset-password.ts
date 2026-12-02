/**
 * Fija la contrasena de un usuario del panel existente.
 * Uso: EMAIL=... NEW_PASSWORD=... pnpm --filter @phaway/api prisma:reset-password
 * (con DATABASE_URL apuntando a la base donde se quiere aplicar).
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';
import { PrismaClient } from '../src/generated/prisma/client';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

async function main() {
  const email = process.env.EMAIL?.toLowerCase().trim();
  const password = process.env.NEW_PASSWORD;
  if (!email || !password) throw new Error('Faltan EMAIL y NEW_PASSWORD');
  if (password.length < 10) throw new Error('NEW_PASSWORD debe tener al menos 10 caracteres');
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new Error(`No existe el usuario ${email}`);
  await prisma.user.update({
    where: { email },
    data: { passwordHash: await bcrypt.hash(password, 12), isActive: true },
  });
  console.log(`Contrasena actualizada para ${email}`);
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
