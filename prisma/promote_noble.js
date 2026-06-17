/* eslint-disable @typescript-eslint/no-var-requires, @typescript-eslint/no-require-imports */
const { PrismaClient } = require('@prisma/client');
const { PrismaBetterSqlite3 } = require('@prisma/adapter-better-sqlite3');

const adapter = new PrismaBetterSqlite3({ 
  url: "file:./dev.db" 
});
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Searching for user "Noble"...');
  
  // Find case-insensitively or exact match
  const user = await prisma.user.findFirst({
    where: {
      username: {
        equals: 'Noble'
      }
    }
  });

  if (!user) {
    console.error('Error: User "Noble" not found in the database!');
    return;
  }

  console.log(`Found user: ${user.username} (ID: ${user.id}, Role: ${user.role})`);
  
  const updatedUser = await prisma.user.update({
    where: { id: user.id },
    data: { role: 'ADMIN' }
  });

  console.log(`Success! User "${updatedUser.username}" has been promoted to role: ${updatedUser.role}`);
}

main()
  .catch((e) => {
    console.error('Promotion error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
