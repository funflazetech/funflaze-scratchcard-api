import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DbErrorFilter } from './common/db-error.filter';
import { dataSourceOptions } from './database/data-source';
import { BatchesModule } from './modules/batches/batches.module';
import { CampaignsModule } from './modules/campaigns/campaigns.module';
import { HealthModule } from './modules/health/health.module';
import { OpsModule } from './modules/ops/ops.module';
import { ProductsModule } from './modules/products/products.module';
import { QrModule } from './modules/qr/qr.module';
import { RetailerPortalModule } from './modules/retailer-portal/retailer-portal.module';
import { RetailersModule } from './modules/retailers/retailers.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({ ...dataSourceOptions, migrationsRun: false }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 300 }]),
    ScheduleModule.forRoot(),
    HealthModule,
    CampaignsModule,
    ProductsModule,
    QrModule,
    BatchesModule,
    RetailersModule,
    OpsModule,
    RetailerPortalModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_FILTER, useClass: DbErrorFilter },
  ],
})
export class AppModule {}
