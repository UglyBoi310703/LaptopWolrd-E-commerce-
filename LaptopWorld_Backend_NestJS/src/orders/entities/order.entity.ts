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
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { OrderItem } from './order-item.entity';
import { Payment } from '../../payments/entities/payment.entity';
import { OrderStatus } from '../../common/enums/order-status.enum';
import { PaymentMethod } from '../../common/enums/payment-method.enum';
import { OrderStatusHistory } from './order-status-history.entity';
import { Invoice } from '../../invoices/entities/invoice.entity';

@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn()
  order_id: number;

  @Column()
  user_id: number;

  @ManyToOne(() => User, (user) => user.orders, { eager: false })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'enum', enum: OrderStatus, default: OrderStatus.PENDING })
  status: OrderStatus;

  @Column({ type: 'varchar', length: 30, unique: true })
  order_code: string;

  @Column({ type: 'enum', enum: PaymentMethod, default: PaymentMethod.COD })
  payment_method: PaymentMethod;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  total_amount: number;

  @Column()
  shipping_address: string;

  @Column()
  recipient_name: string;

  @Column()
  phone: string;

  @Column({ type: 'text', nullable: true })
  note?: string | null;

  @OneToMany(() => OrderItem, (item) => item.order, { cascade: true })
  items: OrderItem[];

  @OneToMany(() => Payment, (payment) => payment.order, { cascade: true })
  payments: Payment[];

  // Virtual property để lấy payment mới nhất (để backward compatibility)
  payment?: Payment;  

  @OneToMany(() => OrderStatusHistory, (history) => history.order, {
    cascade: true,
    eager: true,
  })
  status_history: OrderStatusHistory[];

  @OneToOne(() => Invoice, (invoice) => invoice.order, {
    nullable: true,
  })
  invoice: Invoice;

  @Column({ type: 'varchar', length: 500, nullable: true })
  cancel_reason?: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}
