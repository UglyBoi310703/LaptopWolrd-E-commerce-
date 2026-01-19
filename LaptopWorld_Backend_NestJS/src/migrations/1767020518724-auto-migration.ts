import { MigrationInterface, QueryRunner } from "typeorm";

export class AutoMigration1767020518724 implements MigrationInterface {
    name = 'AutoMigration1767020518724'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`warehouse_issues\` ADD \`recipient\` varchar(255) NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`warehouse_issues\` DROP COLUMN \`recipient\``);
    }

}
