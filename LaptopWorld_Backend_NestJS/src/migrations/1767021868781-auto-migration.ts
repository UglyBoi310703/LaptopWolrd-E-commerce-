import { MigrationInterface, QueryRunner } from "typeorm";

export class AutoMigration1767021868781 implements MigrationInterface {
    name = 'AutoMigration1767021868781'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`invoices\` ADD \`payment_method\` enum ('COD', 'MOMO', 'VNPAY') NULL`);
        await queryRunner.query(`ALTER TABLE \`invoices\` ADD \`payment_reference\` varchar(255) NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`invoices\` DROP COLUMN \`payment_reference\``);
        await queryRunner.query(`ALTER TABLE \`invoices\` DROP COLUMN \`payment_method\``);
    }

}
