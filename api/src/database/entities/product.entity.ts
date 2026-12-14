import { Column, Entity } from 'typeorm';
import { BaseEntity } from './base';

@Entity('products')
export class Product extends BaseEntity {
  @Column({ type: 'varchar', length: 32, unique: true })
  itemCode: string;

  @Column({ type: 'varchar', length: 120 })
  name: string;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @Column({ type: 'integer', default: 0 })
  sortOrder: number;

  /** 2–4 capital letters printed before every box code of this item (FUSS → FS). */
  @Column({ type: 'varchar', length: 4, nullable: true, unique: true })
  codePrefix: string | null;
}
