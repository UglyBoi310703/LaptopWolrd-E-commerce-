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
import { ReviewsService } from './reviews.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { UserRole } from '../common/enums/user-role.enum';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { DeleteReviewDto } from './dto/delete-review.dto';

@ApiTags('reviews')
@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) { }

  @Get('product/:product_id')
  findByProduct(@Param('product_id') product_id: number, @Query() pagination: PaginationQueryDto) {
    return this.reviewsService.findByProduct(product_id, pagination);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('me')
  findMyReviews(@CurrentUser() user, @Query() pagination: PaginationQueryDto) {
    return this.reviewsService.findByUser(user.user_id, pagination);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('order/:order_id')
  findByOrder(
    @CurrentUser() user,
    @Param('order_id') order_id: number,
    @Query() pagination: PaginationQueryDto,
  ) {
    return this.reviewsService.findByOrder(order_id, user.user_id, user.role, pagination);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post()
  create(@CurrentUser() user, @Body() dto: CreateReviewDto) {
    return this.reviewsService.create(user.user_id, dto);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  update(
    @CurrentUser() user,
    @Param('id') id: number,
    @Body() dto: UpdateReviewDto,
  ) {
    return this.reviewsService.update(user.user_id, id, dto, user.role);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Get('flagged')
  getFlagged(@Query() pagination: PaginationQueryDto) {
    return this.reviewsService.findFlagged(pagination);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  @Delete(':id')
  remove(@CurrentUser() admin, @Param('id') id: number, @Body() dto: DeleteReviewDto) {
    return this.reviewsService.adminRemove(id, dto, admin.user_id);
  }
}
