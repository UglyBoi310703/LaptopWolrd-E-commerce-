import {
    Controller,
    Get,
    Post,
    Body,
    Patch,
    Param,
    Delete,
    UseGuards,
    HttpCode,
    HttpStatus,
} from '@nestjs/common';
import {
    ApiBearerAuth,
    ApiTags,
    ApiOperation,
    ApiResponse,
} from '@nestjs/swagger';
import { PaymentMethodsService } from './payment-methods.service';
import { CreatePaymentMethodDto } from './dto/create-payment-method.dto';
import { UpdatePaymentMethodDto } from './dto/update-payment-method.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';

@ApiTags('Payment Methods')
@Controller('payment-methods')
export class PaymentMethodsController {
    constructor(private readonly paymentMethodsService: PaymentMethodsService) { }

    // Public endpoint - get all active payment methods
    @Get()
    @ApiOperation({ summary: 'Get all active payment methods' })
    @ApiResponse({
        status: 200,
        description: 'List of active payment methods',
    })
    async findAll() {
        return await this.paymentMethodsService.findAll(true);
    }

    // Admin endpoint - create new payment method
    @Post()
    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.ADMIN)
    @ApiOperation({ summary: 'Create new payment method (Admin only)' })
    @ApiResponse({
        status: 201,
        description: 'Payment method created successfully',
    })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @ApiResponse({ status: 403, description: 'Forbidden' })
    @HttpCode(HttpStatus.CREATED)
    async create(@Body() createPaymentMethodDto: CreatePaymentMethodDto) {
        return await this.paymentMethodsService.create(createPaymentMethodDto);
    }

    // Admin endpoint - get all payment methods (including inactive)
    @Get('admin/all')
    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.ADMIN)
    @ApiOperation({ summary: 'Get all payment methods including inactive (Admin only)' })
    @ApiResponse({
        status: 200,
        description: 'List of all payment methods',
    })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @ApiResponse({ status: 403, description: 'Forbidden' })
    async findAllAdmin() {
        return await this.paymentMethodsService.findAll(false);
    }

    // Admin endpoint - get single payment method by ID
    @Get(':id')
    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.ADMIN)
    @ApiOperation({ summary: 'Get payment method by ID (Admin only)' })
    @ApiResponse({
        status: 200,
        description: 'Payment method details',
    })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @ApiResponse({ status: 403, description: 'Forbidden' })
    @ApiResponse({ status: 404, description: 'Payment method not found' })
    async findOne(@Param('id') id: string) {
        return await this.paymentMethodsService.findOne(+id);
    }

    // Admin endpoint - update payment method
    @Patch(':id')
    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.ADMIN)
    @ApiOperation({ summary: 'Update payment method (Admin only)' })
    @ApiResponse({
        status: 200,
        description: 'Payment method updated successfully',
    })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @ApiResponse({ status: 403, description: 'Forbidden' })
    @ApiResponse({ status: 404, description: 'Payment method not found' })
    async update(
        @Param('id') id: string,
        @Body() updatePaymentMethodDto: UpdatePaymentMethodDto,
    ) {
        return await this.paymentMethodsService.update(+id, updatePaymentMethodDto);
    }

    // Admin endpoint - delete payment method
    @Delete(':id')
    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.ADMIN)
    @ApiOperation({ summary: 'Delete payment method (Admin only)' })
    @ApiResponse({
        status: 200,
        description: 'Payment method deleted successfully',
    })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @ApiResponse({ status: 403, description: 'Forbidden' })
    @ApiResponse({ status: 404, description: 'Payment method not found' })
    async delete(@Param('id') id: string) {
        return await this.paymentMethodsService.delete(+id);
    }
}
