import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn, Unique } from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Product } from '../../products/entities/product.entity';

@Entity('wishlist')
@Unique(['user_id', 'product_id'])
export class Wishlist {
    @PrimaryGeneratedColumn()
    wishlist_id: number;

    @Column()
    user_id: number;

    @Column()
    product_id: number;

    @CreateDateColumn({ type: 'timestamp' })
    added_at: Date;

    @ManyToOne(() => User, (user) => user.wishlists, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'user_id' })
    user: User;

    @ManyToOne(() => Product, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'product_id' })
    product: Product;
}
