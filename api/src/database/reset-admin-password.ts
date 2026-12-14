/**
 * Server-side recovery: give an admin a new temporary password (they must change it at next login).
 * Usage: pnpm admin:reset-password someone@example.com
 */
import { hashPassword, tempPassword } from '../modules/admin-auth/password';
import dataSource from './data-source';
import { AdminUser } from './entities';

async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) throw new Error('Usage: pnpm admin:reset-password <email>');
  await dataSource.initialize();
  const repo = dataSource.getRepository(AdminUser);
  const user = await repo.findOneBy({ email });
  if (!user) throw new Error(`No admin user with email ${email}`);
  const password = tempPassword();
  await repo.update(user.id, {
    passwordHash: await hashPassword(password),
    mustChangePassword: true,
    tokenVersion: user.tokenVersion + 1,
    failedLogins: 0,
    lockedUntil: null,
    active: true,
  });
  await dataSource.destroy();
  console.log(`New temporary password for ${email}: ${password}`);
  console.log('Log in with it, then set your own password.');
}

main().catch((e: Error) => {
  console.error(e.message);
  process.exit(1);
});
