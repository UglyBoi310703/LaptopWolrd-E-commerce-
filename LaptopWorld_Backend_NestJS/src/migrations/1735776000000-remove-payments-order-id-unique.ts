import { MigrationInterface, QueryRunner } from "typeorm";

export class RemovePaymentsOrderIdUnique1735776000000 implements MigrationInterface {
    name = 'RemovePaymentsOrderIdUnique1735776000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Xóa unique constraint trên order_id trong bảng payments
        // Vì đã thay đổi từ OneToOne sang ManyToOne, một order có thể có nhiều payments
        
        // Bước 1: Tìm tên foreign key constraint
        const table = await queryRunner.getTable('payments');
        if (!table) {
            return;
        }
        
        const foreignKey = table.foreignKeys.find(
            fk => fk.columnNames.includes('order_id')
        );
        
        if (!foreignKey) {
            return;
        }
        
        const fkName = foreignKey.name;
        
        // Bước 2: Xóa foreign key constraint
        await queryRunner.query(`
            ALTER TABLE \`payments\` 
            DROP FOREIGN KEY \`${fkName}\`
        `);
        
        // Bước 3: Xóa unique index
        await queryRunner.query(`
            ALTER TABLE \`payments\` 
            DROP INDEX \`REL_b2f7b823a21562eeca20e72b00\`
        `);
        
        // Bước 4: Tạo lại foreign key constraint (không unique)
        await queryRunner.query(`
            ALTER TABLE \`payments\` 
            ADD CONSTRAINT \`${fkName}\` 
            FOREIGN KEY (\`order_id\`) 
            REFERENCES \`orders\`(\`order_id\`) 
            ON DELETE CASCADE 
            ON UPDATE CASCADE
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Rollback: Khôi phục unique constraint
        // Lưu ý: Chỉ rollback nếu không có duplicate order_id
        
        const table = await queryRunner.getTable('payments');
        if (!table) {
            return;
        }
        
        const foreignKey = table.foreignKeys.find(
            fk => fk.columnNames.includes('order_id')
        );
        
        if (!foreignKey) {
            return;
        }
        
        const fkName = foreignKey.name;
        
        // Xóa foreign key
        await queryRunner.query(`
            ALTER TABLE \`payments\` 
            DROP FOREIGN KEY \`${fkName}\`
        `);
        
        // Tạo lại unique index
        await queryRunner.query(`
            ALTER TABLE \`payments\` 
            ADD UNIQUE INDEX \`REL_b2f7b823a21562eeca20e72b00\` (\`order_id\`)
        `);
        
        // Tạo lại foreign key với unique index
        await queryRunner.query(`
            ALTER TABLE \`payments\` 
            ADD CONSTRAINT \`${fkName}\` 
            FOREIGN KEY (\`order_id\`) 
            REFERENCES \`orders\`(\`order_id\`) 
            ON DELETE CASCADE 
            ON UPDATE CASCADE
        `);
    }
}

