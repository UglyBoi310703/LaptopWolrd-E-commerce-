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
import { WarehouseIssueItem } from './warehouse-issue-item.entity';
import { Invoice } from '../../invoices/entities/invoice.entity';

/**
 * Trạng thái Phiếu Xuất Kho:
 * - DRAFT: Nháp, chưa hoàn tất
 * - COMPLETED: Đã hoàn tất, đã cập nhật serial status
 * - CANCELLED: Đã hủy
 */
export enum IssueStatus {
  DRAFT = 'DRAFT', // Nháp
  COMPLETED = 'COMPLETED', // Đã hoàn tất
  CANCELLED = 'CANCELLED', // Đã hủy
}

/**
 * Loại Phiếu Xuất Kho:
 * - SALE: Xuất bán (serial → SOLD)
 * - WARRANTY: Xuất bảo hành (serial → UNDER_WARRANTY)
 * - RETURN: Trả hàng (serial → RETURNED)
 * - TRANSFER: Chuyển kho (serial → EXPORTED)
 * - OTHER: Khác
 */
export enum IssueType {
  SALE = 'SALE', // Xuất bán
  WARRANTY = 'WARRANTY', // Xuất bảo hành
  RETURN = 'RETURN', // Trả hàng
  TRANSFER = 'TRANSFER', // Chuyển kho
  OTHER = 'OTHER', // Khác
}

@Entity('warehouse_issues')
export class WarehouseIssue {
  @PrimaryGeneratedColumn()
  issue_id: number;

  @Column({ type: 'varchar', length: 50, unique: true })
  issue_code: string; // Mã phiếu xuất (tự động tạo)

  @Column({ type: 'date' })
  issue_date: Date; // Ngày xuất kho

  @Column({ type: 'enum', enum: IssueStatus, default: IssueStatus.DRAFT })
  status: IssueStatus;

  @Column({ type: 'enum', enum: IssueType, default: IssueType.OTHER })
  issue_type: IssueType;

  @Column({ nullable: true })
  invoice_id?: number;

  @Column({ type: 'varchar', length: 255, nullable: true })
  destination?: string; // Địa điểm đích (nếu chuyển kho)

  @Column({ type: 'varchar', length: 255, nullable: true })
  recipient?: string; // Người nhận (nếu issue_type = SALE: "tên người mua hàng + số điện thoại" từ invoice)

  @Column({ type: 'text', nullable: true })
  notes?: string;

  @Column()
  created_by: number; // User ID của người tạo phiếu

  /**
   * Người chịu trách nhiệm (có thể khác người tạo)
   */
  @Column({ nullable: true })
  responsible_user_id?: number; // User ID của người chịu trách nhiệm

  @ManyToOne(() => User, { eager: false })
  @JoinColumn({ name: 'created_by' })
  creator: User;

  @ManyToOne(() => User, { eager: false, nullable: true })
  @JoinColumn({ name: 'responsible_user_id' })
  responsible_user?: User;

  @OneToMany(() => WarehouseIssueItem, (item) => item.issue, {
    cascade: true,
  })
  items: WarehouseIssueItem[];

  @ManyToOne(() => Invoice, { eager: false, nullable: true })
  @JoinColumn({ name: 'invoice_id' })
  invoice?: Invoice;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}

