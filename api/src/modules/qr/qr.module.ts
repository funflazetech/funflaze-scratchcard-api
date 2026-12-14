import { Perm } from '../admin-auth/admin-auth.guard';
import { Body, Controller, Get, Module, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AssignQrDto, GenerateQrDto, QrQuery } from './qr.dto';
import { QrService } from './qr.service';

@ApiTags('admin · qr codes')
@Perm('qr')
@Controller('admin/qr-codes')
export class QrController {
  constructor(private readonly service: QrService) {}

  @Post('generate')
  generate(@Body() dto: GenerateQrDto) {
    return this.service.generate(dto);
  }

  @Get()
  list(@Query() query: QrQuery) {
    return this.service.list(query);
  }

  @Get('batches')
  batches() {
    return this.service.listBatches();
  }

  @Post('assign')
  assign(@Body() dto: AssignQrDto) {
    return this.service.assign(dto);
  }

  @Get(':idOrToken')
  get(@Param('idOrToken') idOrToken: string) {
    return this.service.get(idOrToken);
  }

  @Post(':id/unassign')
  unassign(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.unassign(id);
  }

  @Post(':id/disable')
  disable(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.disable(id);
  }

  @Post(':id/enable')
  enable(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.enable(id);
  }
}

@Module({
  controllers: [QrController],
  providers: [QrService],
  exports: [QrService],
})
export class QrModule {}
