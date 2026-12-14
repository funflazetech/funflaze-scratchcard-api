import { Perm, SIGNED_IN } from '../admin-auth/admin-auth.guard';
import { Body, ConflictException, Controller, Get, Injectable, Module, NotFoundException, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiTags, PartialType } from '@nestjs/swagger';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Transform } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, IsString, Length, Matches, Min, ValidateIf } from 'class-validator';
import { Repository } from 'typeorm';
import { BoxCode, Product } from '../../database/entities';

export class CreateProductDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @Matches(/^[A-Z0-9][A-Z0-9-]{1,31}$/, { message: 'itemCode must be letters, digits or dashes (e.g. BC-001)' })
  itemCode: string;

  @IsString()
  @Length(2, 120)
  name: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() || null : value))
  @ValidateIf((_, v) => v !== null)
  @Matches(/^[A-Z]{2,4}$/, { message: 'Code prefix must be 2–4 capital letters (e.g. FS)' })
  codePrefix?: string | null;
}

export class UpdateProductDto extends PartialType(CreateProductDto) {}

export class ProductQuery {
  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  active?: boolean;
}

@Injectable()
export class ProductsService {
  constructor(@InjectRepository(Product) private readonly products: Repository<Product>) {}

  list(query: ProductQuery) {
    return this.products.find({
      where: query.active === undefined ? {} : { active: query.active },
      order: { sortOrder: 'ASC', name: 'ASC' },
    });
  }

  async get(id: string) {
    const product = await this.products.findOneBy({ id });
    if (!product) throw new NotFoundException('Item not found');
    return product;
  }

  create(dto: CreateProductDto) {
    return this.products.save(this.products.create(dto));
  }

  async update(id: string, dto: UpdateProductDto) {
    const product = await this.get(id);
    if (dto.codePrefix !== undefined && dto.codePrefix !== product.codePrefix && (await this.products.manager.existsBy(BoxCode, { productId: id }))) {
      throw new ConflictException('Box codes were already printed with the old prefix, so it cannot change');
    }
    return this.products.save(Object.assign(product, dto));
  }
}

@ApiTags('admin · items')
@Perm('items')
@Controller('admin/products')
export class ProductsController {
  constructor(private readonly service: ProductsService) {}

  /** Dropdown data for card and box-code pages, so any signed-in admin may read it. */
  @Perm(SIGNED_IN)
  @Get()
  list(@Query() query: ProductQuery) {
    return this.service.list(query);
  }

  @Post()
  create(@Body() dto: CreateProductDto) {
    return this.service.create(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateProductDto) {
    return this.service.update(id, dto);
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([Product])],
  controllers: [ProductsController],
  providers: [ProductsService],
  exports: [ProductsService],
})
export class ProductsModule {}
