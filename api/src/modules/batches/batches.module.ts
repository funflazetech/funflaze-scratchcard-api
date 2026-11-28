import { Body, Controller, Get, Module, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { BatchQuery, CreateBatchDto, UpdateBatchDto } from './batches.dto';
import { BatchesService } from './batches.service';
import { StockService } from './stock.service';

@ApiTags('admin · card batches')
@Controller('admin/batches')
export class BatchesController {
  constructor(private readonly service: BatchesService) {}

  @Get()
  list(@Query() query: BatchQuery) {
    return this.service.list(query);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.get(id);
  }

  @Post()
  create(@Body() dto: CreateBatchDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateBatchDto) {
    return this.service.update(id, dto);
  }
}

@Module({
  controllers: [BatchesController],
  providers: [BatchesService, StockService],
  exports: [StockService],
})
export class BatchesModule {}
