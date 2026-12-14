import { Perm } from '../admin-auth/admin-auth.guard';
import { Body, Controller, Get, Module, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { BatchesModule } from '../batches/batches.module';
import { CreateRetailerDto, RejectRetailerDto, RetailerQuery, UpdateRetailerDto } from './retailers.dto';
import { RetailersService } from './retailers.service';

@ApiTags('admin · retailers')
@Perm('retailers')
@Controller('admin/retailers')
export class RetailersController {
  constructor(private readonly service: RetailersService) {}

  @Get()
  list(@Query() query: RetailerQuery) {
    return this.service.list(query);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.get(id);
  }

  @Post()
  create(@Body() dto: CreateRetailerDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateRetailerDto) {
    return this.service.update(id, dto);
  }

  @Post(':id/approve')
  approve(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.approve(id);
  }

  @Post(':id/reject')
  reject(@Param('id', ParseUUIDPipe) id: string, @Body() dto: RejectRetailerDto) {
    return this.service.reject(id, dto.reason);
  }

  @Post(':id/suspend')
  suspend(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.suspend(id);
  }

  @Post(':id/reinstate')
  reinstate(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.reinstate(id);
  }
}

@Module({
  imports: [BatchesModule],
  controllers: [RetailersController],
  providers: [RetailersService],
})
export class RetailersModule {}
