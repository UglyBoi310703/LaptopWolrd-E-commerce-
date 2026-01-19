import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Order } from '../../orders/entities/order.entity';
import { InvoiceItem } from './invoice-item.entity';
import { WarehouseIssue } from '../../warehouses/entities/warehouse-issue.entity';
import { PaymentMethod } from '../../common/enums/payment-method.enum';

export enum InvoiceStatus {
  DRAFT = 'DRAFT', // Nháp, chưa phát sinh hiệu lực
  ISSUED = 'ISSUED', // Đã phát hành (chuẩn bị giao hàng)
  PAID = 'PAID', // Đã thanh toán (bán thành công)
  CANCELLED = 'CANCELLED', // Hủy
}

export enum InvoiceType {
  ONLINE = 'ONLINE', // Từ đơn đặt hàng online
  POS = 'POS', // Bán trực tiếp tại cửa hàng
}

@Entity('invoices')
@Index(['order_id'])
export class Invoice {
  @PrimaryGeneratedColumn()
  invoice_id: number;

  @Column({ type: 'varchar', length: 50, unique: true })
  invoice_code: string; // Mã hóa đơn (tự động tạo)

  @Column({ type: 'date' })
  invoice_date: Date; // Ngày phát hành hóa đơn (ngày bán)

  @Column({ type: 'enum', enum: InvoiceStatus, default: InvoiceStatus.DRAFT })
  status: InvoiceStatus;

  @Column({ type: 'enum', enum: InvoiceType, default: InvoiceType.POS })
  invoice_type: InvoiceType; // ONLINE hoặc POS

  @Column({ nullable: true, name: 'order_id' })
  order_id: number | null; // Liên kết với Order (nếu có, chỉ khi invoice_type = ONLINE)

  @OneToOne(() => Order, (order) => order.invoice)
  @JoinColumn({ name: 'order_id' })
  order: Order;

  @Column({ nullable: true })
  customer_id?: number; // User ID của khách hàng (nullable cho khách vãng lai)

  @ManyToOne(() => User, { eager: false, nullable: true })
  @JoinColumn({ name: 'customer_id' })
  customer?: User;

  @Column({ type: 'varchar', length: 255 })
  customer_name: string; // Tên khách hàng (lưu tại thời điểm bán)

  @Column({ type: 'varchar', length: 20 })
  customer_phone: string; // SĐT khách hàng

  @Column({ type: 'varchar', length: 500, nullable: true })
  customer_address?: string; // Địa chỉ khách hàng

  @Column({ type: 'varchar', length: 20, nullable: true })
  customer_tax_code?: string; // Mã số thuế (nếu có)

  @Column({ type: 'decimal', precision: 15, scale: 2 })
  total_amount: number; // Tổng tiền

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  tax_amount: number; // Thuế VAT

  @Column({ type: 'decimal', precision: 15, scale: 2 })
  final_amount: number; // Tổng tiền sau thuế

  @Column({ type: 'enum', enum: PaymentMethod, nullable: true })
  payment_method?: PaymentMethod; // Phương thức thanh toán (lấy từ order nếu invoice được tạo từ order)

  @Column({ type: 'varchar', length: 255, nullable: true })
  payment_reference?: string; // Mã giao dịch VNPAY hoặc mã tham chiếu thanh toán

  @Column({ type: 'text', nullable: true })
  notes?: string;

  @OneToMany(() => InvoiceItem, (item) => item.invoice, { cascade: true })
  items: InvoiceItem[];

  @OneToMany(() => WarehouseIssue, (issue) => issue.invoice)
  warehouseIssues?: WarehouseIssue[];

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}

