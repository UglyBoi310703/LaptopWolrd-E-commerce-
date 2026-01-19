import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';

export enum NotificationType {
    ORDER = 'order',
    PAYMENT = 'payment',
    REVIEW = 'review',
    PROMOTION = 'promotion',
    SYSTEM = 'system',
}

@Entity('notifications')
export class Notification {
    @PrimaryGeneratedColumn()
    notification_id: number;

    @Column()
    user_id: number;

    @Column({ type: 'varchar', length: 255 })
    title: string;

    @Column({ type: 'text' })
    message: string;

    @Column({ type: 'enum', enum: NotificationType, default: NotificationType.SYSTEM })
    type: NotificationType;

    @Column({ type: 'int', nullable: true })
    reference_id: number;

    @Column({ type: 'varchar', length: 255, nullable: true })
    link_url: string;

    @Column({ type: 'boolean', default: false })
    is_read: boolean;

    @CreateDateColumn({ type: 'timestamp' })
    created_at: Date;

    @Column({ type: 'datetime', nullable: true })
    read_at: Date;

    @ManyToOne(() => User, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'user_id' })
    user: User;
}
