import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    OneToMany,
  } from 'typeorm';

  import { FlashSaleProduct } from './flash-sale-product.entity';
import { ApiProperty } from '@nestjs/swagger';
  
  export enum FlashSaleStatus {
    UPCOMING = 'UPCOMING',
    ONGOING = 'ONGOING',
    ENDED = 'ENDED',
    CANCELLED = 'CANCELLED',
  }
  
  @Entity('flash_sales')
  export class FlashSale {
 
    @PrimaryGeneratedColumn()
    flash_sale_id: number;
  
    @Column({ type: 'varchar', length: 255 })
    name: string;
  
    @Column({ type: 'text', nullable: true })
    description: string;
  
    @Column({ type: 'timestamp' })
    start_time: Date;
  
    @Column({ type: 'timestamp' })
    end_time: Date;
  
    @Column({
      type: 'enum',
      enum: FlashSaleStatus,
      default: FlashSaleStatus.UPCOMING,
    })
    status: FlashSaleStatus;
  
    @Column({ type: 'boolean', default: true })
    is_active: boolean;
  
    @CreateDateColumn({ type: 'timestamp' })
    created_at: Date;

    @UpdateDateColumn({ type: 'timestamp' })
    updated_at: Date;
  
    // Relations
    @OneToMany(() => FlashSaleProduct, (flashSaleProduct) => flashSaleProduct.flashSale)
    flashSaleProducts: FlashSaleProduct[];
  }