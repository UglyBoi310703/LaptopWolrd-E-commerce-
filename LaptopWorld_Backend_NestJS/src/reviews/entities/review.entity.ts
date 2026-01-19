import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Product } from '../../products/entities/product.entity';
import { Order } from '../../orders/entities/order.entity';

@Entity('reviews')
export class Review {
  @PrimaryGeneratedColumn()
  review_id: number;

  @Column()
  user_id: number;

  @ManyToOne(() => User, (user) => user.reviews, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column()
  product_id: number;

  @ManyToOne(() => Product, (product) => product.reviews, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'product_id' })
  product: Product;

  @Column()
  order_id: number;

  @ManyToOne(() => Order, (order) => order.items, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'order_id' })
  order: Order;

  @Column({ type: 'int' })
  rating: number;

  @Column({ type: 'text' })
  comment: string;

  // ========================================
  // TRẠNG THÁI HIỂN THỊ & KIỂM DUYỆT
  // ========================================

  // Quyết định review có hiển thị công khai không
  // Mặc định true → hiển thị ngay khi tạo
  @Column({ default: true })
  is_visible: boolean;

  // Review đã được admin duyệt thủ công chưa (override flagged)
  @Column({ default: false })
  approved_manually: boolean;

  // Admin nào duyệt thủ công (nếu có)
  @Column({ type: 'int', nullable: true })
  approved_by?: number | null;

  // Review có bị OpenAI flagged không
  @Column({ default: false })
  flagged: boolean;

  // Lý do OpenAI flagged (categories + scores)
  @Column({ type: 'text', nullable: true })
  flag_reason?: string | null;

  // Thời điểm bị flagged (để sort danh sách admin)
  @Column({ type: 'datetime', nullable: true })
  flagged_at?: Date | null;

  // ========================================
  // KHI ADMIN XÓA
  // ========================================

  @Column({ type: 'int', nullable: true })
  deleted_by?: number | null;

  @Column({ type: 'text', nullable: true })
  deleted_reason?: string | null;

  @Column({ type: 'datetime', nullable: true })
  deleted_at?: Date | null;

  // ========================================
  // TIMESTAMP
  // ========================================

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}