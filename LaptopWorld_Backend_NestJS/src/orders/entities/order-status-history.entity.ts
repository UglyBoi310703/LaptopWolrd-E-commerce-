import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Order } from './order.entity';
import { OrderStatus } from '../../common/enums/order-status.enum';
import { User } from '../../users/entities/user.entity';

@Entity('order_status_history')
export class OrderStatusHistory {
  @PrimaryGeneratedColumn()
  order_status_history_id: number;

  @Column()
  order_id: number;

  @ManyToOne(() => Order, (order) => order.status_history, {
    eager: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'order_id' })
  order: Order;

  @Column({
    type: 'enum',
    enum: OrderStatus,
    nullable: true, // initial state change may not have a previous status
  })
  from_status: OrderStatus | null;

  @Column({ type: 'enum', enum: OrderStatus })
  to_status: OrderStatus;

  @Column({ type: 'int', nullable: true })
  changed_by_user_id?: number | null;

  @ManyToOne(() => User, (user) => user.user_id, { eager: false, onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'changed_by_user_id' })
  changed_by_user?: User | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  note?: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}

