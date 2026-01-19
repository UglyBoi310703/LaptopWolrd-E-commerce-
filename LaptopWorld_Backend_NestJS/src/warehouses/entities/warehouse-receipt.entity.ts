import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { WarehouseReceiptItem } from './warehouse-receipt-item.entity';

/**
 * Trạng thái Phiếu Nhập Kho:
 * - DRAFT: Nháp, chưa hoàn tất
 * - COMPLETED: Đã hoàn tất, đã sinh serials
 * - CANCELLED: Đã hủy
 */
export enum ReceiptStatus {
  DRAFT = 'DRAFT', // Nháp
  COMPLETED = 'COMPLETED', // Đã hoàn tất (đã sinh serials)
  CANCELLED = 'CANCELLED', // Đã hủy
}

/**
 * Loại Phiếu Nhập Kho:
 * - PURCHASE: Nhập từ nhà cung cấp
 * - CUSTOMER_RETURN: Khách trả hàng
 */
export enum ReceiptType {
  PURCHASE = 'PURCHASE', // Nhập từ nhà cung cấp
  CUSTOMER_RETURN = 'CUSTOMER_RETURN', // Khách trả hàng
}

@Entity('warehouse_receipts')
export class WarehouseReceipt {
  @PrimaryGeneratedColumn()
  receipt_id: number;

  @Column({ type: 'varchar', length: 50, unique: true })
  receipt_code: string; // Mã phiếu nhập (tự động tạo)

  @Column({ type: 'date' })
  receipt_date: Date; // Ngày nhập kho

  @Column({ type: 'enum', enum: ReceiptStatus, default: ReceiptStatus.DRAFT })
  status: ReceiptStatus;

  @Column({ type: 'enum', enum: ReceiptType, default: ReceiptType.PURCHASE })
  receipt_type: ReceiptType; // Loại phiếu nhập

  /**
   * Người chịu trách nhiệm (có thể khác người tạo)
   */
  @Column({ nullable: true })
  responsible_user_id?: number; // User ID của người chịu trách nhiệm

  @Column({ type: 'varchar', length: 255, nullable: true })
  supplier_name?: string; // Tên nhà cung cấp (hãng)

  @Column({ type: 'text', nullable: true })
  notes?: string;

  @Column()
  created_by: number; // User ID của người tạo phiếu

  @ManyToOne(() => User, { eager: false })
  @JoinColumn({ name: 'created_by' })
  creator: User;

  @ManyToOne(() => User, { eager: false, nullable: true })
  @JoinColumn({ name: 'responsible_user_id' })
  responsible_user?: User;

  @OneToMany(
    () => WarehouseReceiptItem,
    (item) => item.receipt,
    { cascade: true },
  )
  items: WarehouseReceiptItem[];

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}

