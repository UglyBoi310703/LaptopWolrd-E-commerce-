import { MigrationInterface, QueryRunner } from "typeorm";

export class AutoMigration1767431089706 implements MigrationInterface {
    name = 'AutoMigration1767431089706'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`payments\` DROP FOREIGN KEY \`FK_b2f7b823a21562eeca20e72b006\``);
        await queryRunner.query(`ALTER TABLE \`flash_sale_products\` DROP COLUMN \`max_per_customer\``);
        await queryRunner.query(`ALTER TABLE \`flash_sale_products\` DROP COLUMN \`quantity_limit\``);
        await queryRunner.query(`ALTER TABLE \`flash_sale_products\` DROP COLUMN \`quantity_sold\``);
        await queryRunner.query(`ALTER TABLE \`payments\` ADD CONSTRAINT \`FK_b2f7b823a21562eeca20e72b006\` FOREIGN KEY (\`order_id\`) REFERENCES \`orders\`(\`order_id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`payments\` DROP FOREIGN KEY \`FK_b2f7b823a21562eeca20e72b006\``);
        await queryRunner.query(`ALTER TABLE \`flash_sale_products\` ADD \`quantity_sold\` int NOT NULL COMMENT 'Số lượng đã bán' DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE \`flash_sale_products\` ADD \`quantity_limit\` int NOT NULL COMMENT 'Tổng số lượng sản phẩm trong Flash Sale'`);
        await queryRunner.query(`ALTER TABLE \`flash_sale_products\` ADD \`max_per_customer\` int NOT NULL COMMENT 'Số lượng tối đa mỗi khách hàng được mua (giới hạn mềm)' DEFAULT '1'`);
        await queryRunner.query(`ALTER TABLE \`payments\` ADD CONSTRAINT \`FK_b2f7b823a21562eeca20e72b006\` FOREIGN KEY (\`order_id\`) REFERENCES \`orders\`(\`order_id\`) ON DELETE CASCADE ON UPDATE CASCADE`);
    }

}
