import { MigrationInterface, QueryRunner } from "typeorm";

export class AutoMigration1767076249604 implements MigrationInterface {
    name = 'AutoMigration1767076249604'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`payments\` CHANGE \`method\` \`method\` enum ('CASH', 'COD', 'VNPAY', 'BANK_TRANSFER') NOT NULL`);
        await queryRunner.query(`ALTER TABLE \`invoices\` CHANGE \`payment_method\` \`payment_method\` enum ('CASH', 'COD', 'VNPAY', 'BANK_TRANSFER') NULL`);
        await queryRunner.query(`ALTER TABLE \`orders\` CHANGE \`payment_method\` \`payment_method\` enum ('CASH', 'COD', 'VNPAY', 'BANK_TRANSFER') NOT NULL DEFAULT 'COD'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`orders\` CHANGE \`payment_method\` \`payment_method\` enum ('COD', 'MOMO', 'VNPAY') NOT NULL DEFAULT 'COD'`);
        await queryRunner.query(`ALTER TABLE \`invoices\` CHANGE \`payment_method\` \`payment_method\` enum ('COD', 'MOMO', 'VNPAY') NULL`);
        await queryRunner.query(`ALTER TABLE \`payments\` CHANGE \`method\` \`method\` enum ('COD', 'MOMO', 'VNPAY') NOT NULL`);
    }

}
