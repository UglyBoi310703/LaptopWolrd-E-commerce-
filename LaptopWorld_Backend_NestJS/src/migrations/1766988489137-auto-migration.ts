import { MigrationInterface, QueryRunner } from "typeorm";

export class AutoMigration1766988489137 implements MigrationInterface {
    name = 'AutoMigration1766988489137'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`warehouse_receipt_items\` ADD \`unit_price\` decimal(15,2) NULL`);
        await queryRunner.query(`ALTER TABLE \`warehouse_issue_items\` ADD \`unit_price\` decimal(15,2) NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`warehouse_issue_items\` DROP COLUMN \`unit_price\``);
        await queryRunner.query(`ALTER TABLE \`warehouse_receipt_items\` DROP COLUMN \`unit_price\``);
    }

}
