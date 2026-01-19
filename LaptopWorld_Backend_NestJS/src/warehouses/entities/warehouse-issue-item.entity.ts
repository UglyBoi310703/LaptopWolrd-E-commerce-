import {
  Column,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  JoinColumn,
} from 'typeorm';
import { WarehouseIssue } from './warehouse-issue.entity';
import { Product } from '../../products/entities/product.entity';
import { Serial } from '../../serials/entities/serial.entity';

@Entity('warehouse_issue_items')
export class WarehouseIssueItem {
  @PrimaryGeneratedColumn()
  issue_item_id: number;

  @Column()
  issue_id: number;

  @ManyToOne(() => WarehouseIssue, (issue) => issue.items, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'issue_id' })
  issue: WarehouseIssue;

  @Column()
  product_id: number;

  @ManyToOne(() => Product, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'product_id' })
  product: Product;

  @Column()
  serial_id: number; // Serial cụ thể được xuất

  @ManyToOne(() => Serial, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'serial_id' })
  serial: Serial;

  @Column({ type: 'decimal', precision: 15, scale: 2, nullable: true })
  unit_price?: number; // Đơn giá xuất

  @Column({ type: 'text', nullable: true })
  notes?: string;
}

