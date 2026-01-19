import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CartService } from './cart.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';

@ApiTags('cart')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) { }

  @Get()
  getCart(@CurrentUser() user) {
    return this.cartService.findCart(user.user_id);
  }

  @Post('items')
  addItem(@CurrentUser() user, @Body() dto: AddCartItemDto) {
    return this.cartService.addItem(user.user_id, dto);
  }

  @Patch(':id')
  updateItem(
    @CurrentUser() user,
    @Param('id') id: string,
    @Body() dto: UpdateCartItemDto,
  ) {
    return this.cartService.updateItem(user.user_id, +id, dto);
  }

  @Delete(':id')
  removeItem(@CurrentUser() user, @Param('id') id: string) {
    return this.cartService.removeItem(user.user_id, +id);
  }

  @Post('merge')
  merge(@CurrentUser() user, @Body() items: AddCartItemDto[]) {
    return this.cartService.mergeGuestCart(user.user_id, items);
  }
}
