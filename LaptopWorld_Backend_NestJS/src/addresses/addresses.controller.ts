import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AddressesService } from './addresses.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { CreateAddressDto } from './dto/create-address.dto';
import { UpdateAddressDto } from './dto/update-address.dto';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';

@ApiTags('addresses')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('addresses')
export class AddressesController {
  constructor(private readonly addressesService: AddressesService) { }

  @Get()
  findAll(@CurrentUser() user, @Query() pagination: PaginationQueryDto) {
    return this.addressesService.findAll(user.user_id, pagination);
  }

  @Post()
  create(@CurrentUser() user, @Body() dto: CreateAddressDto) {
    return this.addressesService.create(user.user_id, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser() user,
    @Param('id') id: string,
    @Body() dto: UpdateAddressDto,
  ) {
    return this.addressesService.update(user.user_id, +id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() user, @Param('id') id: string) {
    return this.addressesService.remove(user.user_id, +id);
  }

  @Patch(':id/set-default')
  async setDefaultAddress(
    @CurrentUser() user,
    @Param('id') id: string,
  ) {
    await this.addressesService.setDefaultAddress(user.user_id, +id);
    return {
      success: true,
      message: 'Đã đặt địa chỉ mặc định thành công',
    };
  }
}
