import {
  Column,
  Entity,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
  JoinColumn,
} from 'typeorm';
import { WarehouseReceipt } from './warehouse-receipt.entity';
import { Product } from '../../products/entities/product.entity';
import { Serial } from '../../serials/entities/serial.entity';

/**
 * WarehouseReceiptItem Entity
 * - Mỗi item = 1 serial (không còn quantity)
 * - Lưu thông tin serial: serial_number (KHÔNG lưu manufacture_date theo nguyên tắc nghiệp vụ mới)
 * - Khi receipt COMPLETED, hệ thống tạo Serial từ item này
 */
@Entity('warehouse_receipt_items')
export class WarehouseReceiptItem {
  @PrimaryGeneratedColumn()
  receipt_item_id: number;

  @Column()
  receipt_id: number;

  @ManyToOne(() => WarehouseReceipt, (receipt) => receipt.items, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'receipt_id' })
  receipt: WarehouseReceipt;

  @Column()
  product_id: number;

  @ManyToOne(() => Product, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'product_id' })
  product: Product;

  /**
   * Thông tin Serial (lưu trong item, sẽ được tạo thành Serial entity khi receipt COMPLETED)
   * CHỈ lưu serial_number, không lưu manufacture_date theo nguyên tắc nghiệp vụ mới
   */
  @Column({ type: 'varchar', length: 100 })
  serial_number: string; // Số serial của laptop

  @Column({ type: 'decimal', precision: 15, scale: 2, nullable: true })
  unit_price?: number; // Đơn giá nhập

  @Column({ type: 'text', nullable: true })
  notes?: string;

  /**
   * Quan hệ với Serial (sau khi receipt COMPLETED)
   * Mỗi receipt_item sẽ sinh ra 1 Serial
   */
  @OneToOne(() => Serial, (serial) => serial.receipt_item, {
    nullable: true,
  })
  serial?: Serial;
}

