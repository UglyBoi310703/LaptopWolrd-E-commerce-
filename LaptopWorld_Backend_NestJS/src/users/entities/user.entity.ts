import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { UserRole } from '../../common/enums/user-role.enum';
import { Address } from '../../addresses/entities/address.entity';
import { Cart } from '../../cart/entities/cart.entity';
import { Order } from '../../orders/entities/order.entity';
import { Review } from '../../reviews/entities/review.entity';
import { Wishlist } from '../../wishlist/entities/wishlist.entity';

// src/users/entities/user.entity.ts (chỉ sửa file này)

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  user_id: number;

  @Column({ type: 'varchar', length: 255 })
  full_name: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  password: string; // nullable vì Google login không cần

  @Column({ type: 'varchar', length: 500, nullable: true })
  avatar_url: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  avatar_public_id: string;
  
  @Column({ type: 'enum', enum: UserRole, default: UserRole.USER })
  role: UserRole;

  @Column({ type: 'boolean', default: false })
  is_banned: boolean;

  // Đổi tên cho rõ nghĩa + đúng yêu cầu
  @Column({ type: 'boolean', default: false })
  is_email_verified: boolean; // <-- đổi từ is_verified → isEmailVerified

  @Column({ type: 'varchar', length: 20, nullable: true })
  phone?: string;

  // Các trường cũ giữ nguyên
  @Column({ type: 'varchar', length: 255, nullable: true })
  refresh_token: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  email_verify_token: string;

  @Column({ type: 'datetime', nullable: true })
  email_verify_expires?: Date; // <-- THÊM TRƯỜNG NÀY (rất quan trọng để chống reuse token)

  @Column({ type: 'varchar', length: 255, nullable: true })
  password_reset_token: string;

  @Column({ type: 'varchar', length: 6, nullable: true })
  password_reset_otp: string; // OTP 6 số cho forgot password

  @Column({ type: 'datetime', nullable: true })
  password_reset_otp_expires: Date; // Thời gian hết hạn OTP

  @Column({ type: 'datetime', nullable: true })
  last_login: Date;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;

  // Relations giữ nguyên...
  @OneToMany(() => Address, (address) => address.user, { cascade: true })
  addresses: Address[];

  @OneToOne(() => Cart, (cart) => cart.user)
  cart: Cart;

  @OneToMany(() => Order, (order) => order.user)
  orders: Order[];

  @OneToMany(() => Review, (review) => review.user)
  reviews: Review[];

  @OneToMany(() => Wishlist, (wishlist) => wishlist.user, { cascade: true })
  wishlists: Wishlist[];
}
