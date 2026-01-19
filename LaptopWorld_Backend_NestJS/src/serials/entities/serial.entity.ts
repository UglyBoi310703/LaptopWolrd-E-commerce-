import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  JoinColumn,
  Index,
} from 'typeorm';
import { Product } from '../../products/entities/product.entity';
import { WarehouseReceiptItem } from '../../warehouses/entities/warehouse-receipt-item.entity';

/**
 * Trạng thái Serial trong vòng đời:
 * - IN_STOCK: Trong kho, chưa xuất
 * - EXPORTED: Đã xuất kho (chưa bán, có thể chuyển kho)
 * - SOLD: Đã bán (có hóa đơn)
 * - RETURNED: Đã trả lại
 * - UNDER_WARRANTY: Đang bảo hành
 */
export enum SerialStatus {
  IN_STOCK = 'IN_STOCK', // Trong kho, chưa xuất
  EXPORTED = 'EXPORTED', // Đã xuất kho (chưa bán)
  SOLD = 'SOLD', // Đã bán (có hóa đơn)
  RETURNED = 'RETURNED', // Đã trả lại
  UNDER_WARRANTY = 'UNDER_WARRANTY', // Đang bảo hành
}

/**
 * Serial Entity
 * - Serial chỉ được sinh ra từ WarehouseReceiptItem khi phiếu nhập kho COMPLETED
 * - Mỗi serial = 1 laptop vật lý
 * - Serial là trung tâm vòng đời: IN_STOCK → EXPORTED → SOLD / RETURNED / UNDER_WARRANTY
 */
@Entity('serials')
@Index(['product_id'])
@Index(['receipt_item_id'])
export class Serial {
  @PrimaryGeneratedColumn()
  serial_id: number;

  @Column({ type: 'varchar', length: 100, unique: true })
  serial_number: string;

  @Column()
  product_id: number;

  @ManyToOne(() => Product, (product) => product.serials, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'product_id' })
  product: Product;

  /**
   * Liên kết với WarehouseReceiptItem - Serial được sinh ra từ item này
   * Khi phiếu nhập kho COMPLETED, hệ thống tạo Serial từ WarehouseReceiptItem
   */
  @Column()
  receipt_item_id: number;

  @ManyToOne(() => WarehouseReceiptItem, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'receipt_item_id' })
  receipt_item: WarehouseReceiptItem;

  @Column({
    type: 'enum',
    enum: SerialStatus,
    default: SerialStatus.IN_STOCK,
  })
  status: SerialStatus;

  // Mirror fields từ Warranty Demo API (SOURCE OF TRUTH)
  @Column({
    type: 'enum',
    enum: ['NOT_ACTIVATED', 'ACTIVE', 'EXPIRED'],
    default: 'NOT_ACTIVATED',
    nullable: true,
  })
  warranty_status?: 'NOT_ACTIVATED' | 'ACTIVE' | 'EXPIRED';

  @Column({ type: 'date', nullable: true })
  warranty_end?: Date;

  @Column({ type: 'timestamp', nullable: true })
  last_warranty_check_at?: Date;

  @Column({ type: 'text', nullable: true })
  notes?: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}

