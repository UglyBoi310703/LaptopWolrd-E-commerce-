import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany, ManyToMany, JoinTable } from 'typeorm';
import { Product } from '../../products/entities/product.entity';
import { Category } from '../../categories/entities/category.entity';

@Entity('brands')
export class Brand {
    @PrimaryGeneratedColumn()
    brand_id: number;

    @Column({ type: 'varchar', length: 255, unique: true })
    brand_name: string;

    @Column({ type: 'varchar', length: 255 })
    slug: string;


    @Column({ type: 'text', nullable: true })
    description: string;

    @Column({ type: 'boolean', default: true })
    is_active: boolean;

    @ManyToMany(() => Category, (category) => category.brands)
    categories: Category[];
    
    @Column({ type: 'varchar', length: 500, nullable: true })
    image_url?: string;
  
    @Column({ type: 'varchar', length: 255, nullable: true })
    image_public_id?: string;
  
    @CreateDateColumn({ type: 'timestamp' })
    created_at: Date;

    @UpdateDateColumn({ type: 'timestamp' })
    updated_at: Date;

    @OneToMany(() => Product, (product) => product.brand, { cascade: true })
    products: Product[];
}
