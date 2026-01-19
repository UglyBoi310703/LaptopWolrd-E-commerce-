import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaymentMethod } from './entities/payment-method.entity';
import { CreatePaymentMethodDto } from './dto/create-payment-method.dto';
import { UpdatePaymentMethodDto } from './dto/update-payment-method.dto';

@Injectable()
export class PaymentMethodsService {
    constructor(
        @InjectRepository(PaymentMethod)
        private readonly paymentMethodRepository: Repository<PaymentMethod>,
    ) { }

    async create(createPaymentMethodDto: CreatePaymentMethodDto) {
        const paymentMethod = this.paymentMethodRepository.create(
            createPaymentMethodDto,
        );
        return await this.paymentMethodRepository.save(paymentMethod);
    }

    async findAll(onlyActive = false) {
        const query = this.paymentMethodRepository.createQueryBuilder(
            'payment_method',
        );

        if (onlyActive) {
            query.where('payment_method.is_active = :isActive', { isActive: true });
        }

        return await query
            .orderBy('payment_method.display_order', 'ASC')
            .addOrderBy('payment_method.created_at', 'DESC')
            .getMany();
    }

    async findOne(id: number) {
        const paymentMethod = await this.paymentMethodRepository.findOne({
            where: { payment_method_id: id },
        });

        if (!paymentMethod) {
            throw new NotFoundException(
                `Payment method with ID ${id} not found`,
            );
        }

        return paymentMethod;
    }

    async findByCode(code: string) {
        return await this.paymentMethodRepository.findOne({
            where: { code },
        });
    }

    async update(id: number, updatePaymentMethodDto: UpdatePaymentMethodDto) {
        const paymentMethod = await this.findOne(id);
        Object.assign(paymentMethod, updatePaymentMethodDto);
        return await this.paymentMethodRepository.save(paymentMethod);
    }

    async delete(id: number) {
        const paymentMethod = await this.findOne(id);
        await this.paymentMethodRepository.remove(paymentMethod);
        return { success: true };
    }
}
