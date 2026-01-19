import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  JoinColumn,
  ManyToMany,
  JoinTable,
} from 'typeorm';
import { Product } from '../../products/entities/product.entity';
import { Brand } from '../../brands/entities/brand.entity';

@Entity('categories')
export class Category {
  @PrimaryGeneratedColumn()
  category_id: number;

  @Column({ unique: true })
  name: string;

  @Column({ type: 'varchar', length: 255, unique: true, nullable: true })
  slug?: string;

  @Column({ nullable: true })
  description?: string;

  @Column({ nullable: true })
  parent_id?: number;

  @ManyToOne(() => Category, (category) => category.children, {
    nullable: true,
  })
  @JoinColumn({ name: 'parent_id' })
  parent?: Category;

  @OneToMany(() => Category, (category) => category.parent, { cascade: true })
  children: Category[];

  @ManyToMany(() => Brand, (brand) => brand.categories)
  @JoinTable({
    name: 'category_brands',
    joinColumn: { name: 'category_id', referencedColumnName: 'category_id' },
    inverseJoinColumn: { name: 'brand_id', referencedColumnName: 'brand_id' },
  })
  brands: Brand[];

  @OneToMany(() => Product, (product) => product.category, { cascade: true })
  products: Product[];

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @Column({ type: 'varchar', length: 500, nullable: true })
  image_url?: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  image_public_id?: string;

  @CreateDateColumn({ type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt: Date;
}
