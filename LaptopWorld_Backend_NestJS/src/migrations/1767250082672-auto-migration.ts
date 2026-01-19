import { MigrationInterface, QueryRunner } from "typeorm";

export class AutoMigration1767250082672 implements MigrationInterface {
    name = 'AutoMigration1767250082672'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`products\` ADD \`reserved_quantity\` int NOT NULL DEFAULT '0'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`products\` DROP COLUMN \`reserved_quantity\``);
    }

}
