import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { DataSource } from 'typeorm';
import { AppModule } from './app.module';
import { env, isProd } from './config/env';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: true });

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet());
  app.useBodyParser('json', { limit: '100kb' });
  app.enableCors({
    origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
    credentials: true,
  });
  app.setGlobalPrefix('v1');
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      disableErrorMessages: isProd,
    }),
  );
  app.enableShutdownHooks();

  if (!isProd) {
    const config = new DocumentBuilder().setTitle('FunFlaze Scratch API').setVersion('0.1').build();
    SwaggerModule.setup('docs', app, () => SwaggerModule.createDocument(app, config));
  }

  await app.listen(env.PORT);
  Logger.log(`Scratch API on http://localhost:${env.PORT}/v1 ${isProd ? '' : `(docs: /docs)`}`, 'Bootstrap');

  const [db] = await app
    .get(DataSource)
    .query<{ database: string; host: string | null; version: string }[]>(
      `SELECT current_database() AS database, host(inet_server_addr()) AS host, current_setting('server_version') AS version`,
    );
  Logger.log(
    `Database connected: ${db.database} @ ${db.host ?? 'localhost'} (schema "${env.DB_SCHEMA}", Postgres ${db.version})`,
    'Database',
  );
}

void bootstrap();
