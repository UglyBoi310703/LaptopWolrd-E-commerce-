import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('settings')
export class Setting {
    @PrimaryGeneratedColumn()
    setting_id: number;

    @Column({ type: 'varchar', length: 255, unique: true })
    key: string;

    @Column({ type: 'text', nullable: true })
    value: string;

    @Column({ type: 'varchar', length: 50, nullable: true })
    type: string; // string, number, boolean, json

    @CreateDateColumn({ type: 'timestamp' })
    created_at: Date;

    @UpdateDateColumn({ type: 'timestamp' })
    updated_at: Date;
}
