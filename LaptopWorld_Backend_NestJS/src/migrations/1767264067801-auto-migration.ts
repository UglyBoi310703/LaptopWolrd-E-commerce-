import { MigrationInterface, QueryRunner } from "typeorm";

export class AutoMigration1767264067801 implements MigrationInterface {
    name = 'AutoMigration1767264067801'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`warehouse_receipts\` ADD \`receipt_type\` enum ('PURCHASE', 'CUSTOMER_RETURN') NOT NULL DEFAULT 'PURCHASE'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`warehouse_receipts\` DROP COLUMN \`receipt_type\``);
    }

}
