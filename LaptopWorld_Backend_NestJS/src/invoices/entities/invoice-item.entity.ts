import {
  Column,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  JoinColumn,
  Index,
} from 'typeorm';
import { Invoice } from './invoice.entity';
import { Product } from '../../products/entities/product.entity';

/**
 * InvoiceItem - Chứng từ tài chính
 * Invoice chỉ là chứng từ tài chính, KHÔNG chứa serial.
 * Serial được quản lý ở WarehouseIssue (nghiệp vụ kho).
 */
@Entity('invoice_items')
export class InvoiceItem {
  @PrimaryGeneratedColumn()
  invoice_item_id: number;

  @Column()
  invoice_id: number;

  @ManyToOne(() => Invoice, (invoice) => invoice.items, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'invoice_id' })
  invoice: Invoice;

  @Column()
  product_id: number;

  @ManyToOne(() => Product, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'product_id' })
  product: Product;

  @Column({ type: 'int' })
  quantity: number; // Số lượng sản phẩm (cho laptop thường = 1, nhưng vẫn lưu quantity để linh hoạt)

  @Column({ type: 'decimal', precision: 15, scale: 2 })
  unit_price: number; // Giá bán tại thời điểm xuất hóa đơn

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  discount_amount: number; // Giảm giá (nếu có)

  @Column({ type: 'decimal', precision: 15, scale: 2 })
  final_price: number; // Giá cuối cùng sau giảm giá (unit_price * quantity - discount_amount)

  @Column({ type: 'text', nullable: true })
  notes?: string;
}

