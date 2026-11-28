import { Body, Controller, Get, Module, Param, ParseUUIDPipe, Patch, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { BatchesModule } from '../batches/batches.module';
import { CampaignsModule } from '../campaigns/campaigns.module';
import { BlockCustomerDto, ClaimQuery, CustomerQuery } from './ops.dto';
import { OpsService } from './ops.service';

@ApiTags('admin · ops')
@Controller('admin')
export class OpsController {
  constructor(private readonly service: OpsService) {}

  @Get('dashboard')
  dashboard() {
    return this.service.dashboard();
  }

  @Get('claims')
  claims(@Query() query: ClaimQuery) {
    return this.service.claims(query);
  }

  @Get('customers')
  customers(@Query() query: CustomerQuery) {
    return this.service.customers(query);
  }

  @Patch('customers/:id')
  setBlocked(@Param('id', ParseUUIDPipe) id: string, @Body() dto: BlockCustomerDto) {
    return this.service.setBlocked(id, dto);
  }
}

@Module({
  imports: [CampaignsModule, BatchesModule],
  controllers: [OpsController],
  providers: [OpsService],
})
export class OpsModule {}
