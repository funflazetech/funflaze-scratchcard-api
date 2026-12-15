import 'reflect-metadata';
import { join } from 'node:path';
import { DataSource, type DataSourceOptions } from 'typeorm';
import { env } from '../config/env';
import { entities } from './entities';
import { SnakeNamingStrategy } from './naming';

export const dataSourceOptions: DataSourceOptions = {
  type: 'postgres',
  ...(env.DATABASE_URL
    ? { url: env.DATABASE_URL }
    : {
        host: env.DB_HOST,
        port: env.DB_PORT,
        database: env.DB_NAME,
        username: env.DB_USERNAME,
        password: env.DB_PASSWORD,
      }),
  schema: env.DB_SCHEMA,
  ssl: env.DB_SSL ? { rejectUnauthorized: true } : false,
  poolSize: 20,
  extra: { idleTimeoutMillis: 5 * 60_000, connectionTimeoutMillis: 10_000, keepAlive: true },
  entities,
  namingStrategy: new SnakeNamingStrategy(),
  migrations: [join(__dirname, 'migrations', '*.{ts,js}')],
  migrationsTableName: 'migrations',
  migrationsTransactionMode: 'each',
  synchronize: false,
  logging: env.NODE_ENV === 'development' ? ['error', 'warn', 'migration'] : ['error'],
};

export default new DataSource(dataSourceOptions);
