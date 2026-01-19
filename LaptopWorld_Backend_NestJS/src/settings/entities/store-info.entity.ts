import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('store_info')
export class StoreInfo {
  @PrimaryGeneratedColumn()
  store_info_id: number;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  address: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  email: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phone: string;
  @Column('json', { nullable: true }) // Lưu social links dưới dạng JSON: { facebook: 'url', twitter: 'url' }
  social_links: Record<string, string>;
 
  @Column({ type: 'varchar', length: 500, nullable: true })
  favicon_public_id: string;
  
  @Column()
  logo_desktop_tablet_public_id: string;

  @Column()
  logo_mobile_public_id: string;

  @Column()
  logo_footer_public_id: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  favicon_url: string;

  @Column()
  logo_desktop_tablet_url: string;

  @Column()
  logo_mobile_url: string;

  @Column()
  logo_footer_url: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;
}

