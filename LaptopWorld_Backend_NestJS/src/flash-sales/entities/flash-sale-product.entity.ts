import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToOne,
    JoinColumn,
    Index,
  } from 'typeorm';
  import { FlashSale } from './flash-sale.entity';
  import { Product } from '../../products/entities/product.entity';
  
  @Entity('flash_sale_products')
  @Index(['flash_sale_id', 'product_id'], { unique: true })
  export class FlashSaleProduct {
    @PrimaryGeneratedColumn()
    flash_sale_product_id: number;
  
    @Column({ type: 'number' })
    flash_sale_id: number;
  
    @Column({ type: 'number' })
    product_id: number;
  
    @Column({ type: 'decimal', precision: 15, scale: 2 })
    flash_sale_price: number;

    @CreateDateColumn({ type: 'timestamp' })
    created_at: Date;

    @UpdateDateColumn({ type: 'timestamp' })
    updated_at: Date;
  
    // Relations
    @ManyToOne(() => FlashSale, (flashSale) => flashSale.flashSaleProducts)
    @JoinColumn({ name: 'flash_sale_id' })
    flashSale: FlashSale;
  
    @ManyToOne(() => Product)
    @JoinColumn({ name: 'product_id' })
    product: Product;
  }