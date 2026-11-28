import { env } from '../config/env';
import dataSource from './data-source';

const command = process.argv[2];

async function main() {
  if (!['run', 'revert', 'show'].includes(command)) throw new Error('Usage: migrate <run|revert|show>');

  await dataSource.initialize();
  await dataSource.query(`CREATE SCHEMA IF NOT EXISTS ${env.DB_SCHEMA}`);

  if (command === 'run') {
    const ran = await dataSource.runMigrations({ transaction: 'each' });
    console.log(ran.length ? `Applied: ${ran.map((m) => m.name).join(', ')}` : 'No pending migrations');
  } else if (command === 'revert') {
    await dataSource.undoLastMigration({ transaction: 'each' });
    console.log('Reverted last migration');
  } else {
    const pending = await dataSource.showMigrations();
    console.log(pending ? 'Pending migrations exist' : 'Up to date');
  }

  await dataSource.destroy();
}

main().catch(async (err) => {
  console.error(err);
  if (dataSource.isInitialized) await dataSource.destroy();
  process.exit(1);
});
