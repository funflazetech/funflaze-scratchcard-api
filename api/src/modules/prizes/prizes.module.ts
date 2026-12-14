import { Perm, SIGNED_IN } from '../admin-auth/admin-auth.guard';
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiTags, PartialType } from '@nestjs/swagger';
import { InjectDataSource } from '@nestjs/typeorm';
import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Length, Max, Min, ValidateIf } from 'class-validator';
import { DataSource } from 'typeorm';
import { PRIZE_TYPES, type PrizeType } from '../../common/enums';
import { blankToNull, tbl } from '../../common/http';
import { Prize } from '../../database/entities';

export class CreatePrizeDto {
  @IsString()
  @Length(2, 120)
  name: string;

  @IsIn(PRIZE_TYPES)
  type: PrizeType;

  @ValidateIf((o: CreatePrizeDto) => o.type === 'E_VOUCHER')
  @Transform(blankToNull)
  @IsString()
  @Length(2, 40)
  brand?: string | null;

  @ValidateIf((o: CreatePrizeDto) => o.type === 'E_VOUCHER')
  @IsInt()
  @Min(1)
  @Max(1_000_000)
  faceValue?: number | null;

  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;
}

export class UpdatePrizeDto extends PartialType(CreatePrizeDto) {}

@Injectable()
export class PrizesService {
  constructor(@InjectDataSource() private readonly ds: DataSource) {}

  async list() {
    const rows = await this.ds.query(
      `SELECT p.id, p.name, p.type, p.brand, p.face_value, p.active, p.sort_order
         FROM ${tbl('prizes')} p
        ORDER BY p.sort_order, p.name`,
    );
    return rows.map((r: Record<string, unknown>) => ({
      id: r.id,
      name: r.name,
      type: r.type,
      brand: r.brand,
      faceValue: r.face_value,
      active: r.active,
      sortOrder: r.sort_order,
    }));
  }

  async create(dto: CreatePrizeDto) {
    const repo = this.ds.getRepository(Prize);
    const prize = await repo.save(
      repo.create({
        ...dto,
        brand: dto.type === 'E_VOUCHER' ? dto.brand : null,
        faceValue: dto.type === 'E_VOUCHER' ? dto.faceValue : null,
      }),
    );
    return prize;
  }

  async update(id: string, dto: UpdatePrizeDto) {
    const repo = this.ds.getRepository(Prize);
    const prize = await repo.findOneBy({ id });
    if (!prize) throw new NotFoundException('Prize not found');
    if (dto.type && dto.type !== prize.type) throw new BadRequestException('A prize cannot change between physical and e-voucher');
    return repo.save(Object.assign(prize, dto));
  }

}

@ApiTags('admin · prizes & e-vouchers')
@Perm('prizes')
@Controller('admin/prizes')
export class PrizesController {
  constructor(private readonly service: PrizesService) {}

  @Perm(SIGNED_IN)
  @Get()
  list() {
    return this.service.list();
  }

  @Post()
  create(@Body() dto: CreatePrizeDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdatePrizeDto) {
    return this.service.update(id, dto);
  }
}

@Module({
  controllers: [PrizesController],
  providers: [PrizesService],
})
export class PrizesModule {}
