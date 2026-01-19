import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  JoinColumn,
} from 'typeorm';
import { Expose } from 'class-transformer';
import { Category } from '../../categories/entities/category.entity';
import { Brand } from '../../brands/entities/brand.entity';
import { ProductImage } from './product-image.entity';
import { CartItem } from '../../cart/entities/cart-item.entity';
import { OrderItem } from '../../orders/entities/order-item.entity';
import { Review } from '../../reviews/entities/review.entity';
import { Serial } from '../../serials/entities/serial.entity';

@Entity('products')
export class Product {
  @PrimaryGeneratedColumn()
  product_id: number;

  @Column({ type: 'varchar', length: 255 })
  product_name: string;

  @Column({ type: 'varchar', length: 255 })
  slug: string;

  @Column({ type: 'varchar', length: 100, unique: true })
  sku: string;

  @Column({ nullable: true })
  brand_id: number;

  @Column()
  category_id: number;

  @Column({ type: 'decimal', precision: 15, scale: 0 })
  original_price: number;

  @Column({ type: 'decimal', precision: 15, scale: 0 })
  selling_price: number;

  @Column({ type: 'int', default: 0 })
  stock_quantity: number;

  @Column({ type: 'int', default: 0 })
  reserved_quantity: number;

  @Column({ type: 'text', nullable: true })
  short_description: string;

  @Column({ type: 'longtext', nullable: true })
  full_description: string;

  @Column({ type: 'json', nullable: true })
  specifications: Record<string, any>;

  @Column({ type: 'int', default: 0 })
  sold_count: number;

  @Column({ type: 'int', default: 0 })
  view_count: number;

  @Column({ type: 'boolean', default: false })
  is_featured: boolean;

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;

  @ManyToOne(() => Brand, (brand) => brand.products, {
    eager: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'brand_id' })
  brand: Brand;

  @ManyToOne(() => Category, (category) => category.products, {
    eager: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'category_id' })
  category: Category;

  @OneToMany(() => ProductImage, (image) => image.product, {
    onDelete: 'CASCADE',
    cascade: true,
    eager: true,
  })
  images: ProductImage[];

  @OneToMany(() => CartItem, (item) => item.product, {
    onDelete: 'CASCADE',
  })
  cartItems: CartItem[];

  @OneToMany(() => OrderItem, (item) => item.product, {
    onDelete: 'CASCADE',
  })
  orderItems: OrderItem[];

  @OneToMany(() => Review, (review) => review.product, {
    onDelete: 'CASCADE',
  })
  reviews: Review[];

  @OneToMany(() => Serial, (serial) => serial.product, {
    onDelete: 'CASCADE',
  })
  serials: Serial[];

  /**
   * Tính available_quantity = stock_quantity - reserved_quantity
   * Số lượng sản phẩm có thể bán được (đã trừ đi số lượng đã được đặt hàng)
   */
  @Expose()
  get available_quantity(): number {
    return Math.max(0, this.stock_quantity - this.reserved_quantity);
  }
}
