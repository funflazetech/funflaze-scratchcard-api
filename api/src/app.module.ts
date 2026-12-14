import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DbErrorFilter } from './common/db-error.filter';
import { dataSourceOptions } from './database/data-source';
import { AdminAuthModule } from './modules/admin-auth/admin-auth.module';
import { BatchesModule } from './modules/batches/batches.module';
import { BoxCodesModule } from './modules/box-codes/box-codes.module';
import { CampaignsModule } from './modules/campaigns/campaigns.module';
import { CustomerModule } from './modules/customer/customer.module';
import { HealthModule } from './modules/health/health.module';
import { OpsModule } from './modules/ops/ops.module';
import { PrizesModule } from './modules/prizes/prizes.module';
import { ProductsModule } from './modules/products/products.module';
import { QrModule } from './modules/qr/qr.module';
import { RetailerPortalModule } from './modules/retailer-portal/retailer-portal.module';
import { RetailersModule } from './modules/retailers/retailers.module';
import { WinnersModule } from './modules/winners/winners.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({ ...dataSourceOptions, migrationsRun: false }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 300 }]),
    ScheduleModule.forRoot(),
    HealthModule,
    AdminAuthModule,
    CampaignsModule,
    ProductsModule,
    PrizesModule,
    QrModule,
    BatchesModule,
    RetailersModule,
    OpsModule,
    RetailerPortalModule,
    CustomerModule,
    WinnersModule,
    BoxCodesModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_FILTER, useClass: DbErrorFilter },
  ],
})
export class AppModule {}
