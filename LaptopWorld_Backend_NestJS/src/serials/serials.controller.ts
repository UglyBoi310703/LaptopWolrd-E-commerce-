import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
  Query,
  BadRequestException,
  Patch,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { SerialsService } from './serials.service';
import { CreateSerialDto } from './dto/create-serial.dto';
import { UpdateSerialStatusDto } from './dto/update-serial-status.dto';
import { SerialStatus } from './entities/serial.entity';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { FilterSerialDto } from './dto/filter-serial.dto';

@ApiTags('serials')
@Controller('serials')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
export class SerialsController {
  constructor(private readonly serialsService: SerialsService) {}

  @Post()
  create(@Body() createSerialDto: CreateSerialDto) {
    return this.serialsService.create(createSerialDto);
  }

  @Get()
  findAll(
    @Query() filter: FilterSerialDto,
    @Query() pagination: PaginationQueryDto = new PaginationQueryDto(),
  ) {
    return this.serialsService.findAll(filter, pagination);
  }
  @Patch(':id/status')
  updateSerialStatus(
    @Param('id') id: string,
    @Body() updateStatusDto: UpdateSerialStatusDto,
  ) {
    const serialId = parseInt(id, 10);
    if (isNaN(serialId)) {
      throw new BadRequestException('id phải là số hợp lệ');
    }
    return this.serialsService.updateStatus(serialId, updateStatusDto.status);
  }
  // Đặt các route cụ thể TRƯỚC route có parameter :id
  @Get('serial-number/:serialNumber')
  findBySerialNumber(@Param('serialNumber') serialNumber: string) {
    return this.serialsService.findBySerialNumber(serialNumber);
  }

  @Get('product/:product_id')
  findByProduct(@Param('product_id') product_id: string) {
    const productId = parseInt(product_id, 10);
    if (isNaN(productId)) {
      throw new BadRequestException('product_id phải là số hợp lệ');
    }
    return this.serialsService.findByProduct(productId);
  }

  @Get(':id/check-warranty')
  checkWarranty(@Param('id') id: string) {
    const serialId = parseInt(id, 10);
    if (isNaN(serialId)) {
      throw new BadRequestException('id phải là số hợp lệ');
    }
    return this.serialsService.checkWarranty(serialId);
  }

  @Get(':id/warranty-history')
  getWarrantyHistory(@Param('id') id: string) {
    const serialId = parseInt(id, 10);
    if (isNaN(serialId)) {
      throw new BadRequestException('id phải là số hợp lệ');
    }
    return this.serialsService.getWarrantyHistory(serialId);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    const serialId = parseInt(id, 10);
    if (isNaN(serialId)) {
      throw new BadRequestException('id phải là số hợp lệ');
    }
    return this.serialsService.findOne(serialId);
  }
}

