import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const adminUsername = 'admin';
  const existingAdmin = await prisma.user.findUnique({
    where: { username: adminUsername },
  });

  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash('admin123', 10);
    await prisma.user.create({
      data: {
        username: adminUsername,
        password: hashedPassword,
        nama: 'Administrator UjianBersama',
        role: 'ADMIN',
        isActive: true,
        admin: {
          create: {},
        },
      },
    });
    console.log('Seed selesai: Akun admin dibuat (username: admin, password: admin123)');
  } else {
    console.log('Akun admin sudah tersedia, skip seed.');
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });