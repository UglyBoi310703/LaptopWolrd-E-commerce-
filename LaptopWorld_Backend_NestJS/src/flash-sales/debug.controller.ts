import { Controller, Get } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { FlashSale } from './entities/flash-sale.entity';

@Controller('debug')
export class DebugController {
    constructor(private readonly dataSource: DataSource) { }

    @Get('flash-sales-raw')
    async getFlashSalesRaw() {
        const flashSaleRepository = this.dataSource.getRepository(FlashSale);
        const data = await flashSaleRepository.find({
            relations: ['products', 'products.product', 'products.product.images'],
        });
        console.log('Raw data:', JSON.stringify(data, null, 2));
        return data;
    }
}
