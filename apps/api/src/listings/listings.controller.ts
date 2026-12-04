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
import { CurrentUser, RequestUser } from '../common/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  CreateListingDto,
  CreateReviewDto,
  QueryListingsDto,
  UpdateListingDto,
} from './listings.dto';
import { ListingsService } from './listings.service';

@Controller('listings')
export class ListingsController {
  constructor(private readonly listings: ListingsService) {}

  @Get()
  list(@Query() query: QueryListingsDto) {
    return this.listings.list(query);
  }

  @Get('featured')
  featured() {
    return this.listings.featured();
  }

  @Get('mine')
  @UseGuards(JwtAuthGuard)
  mine(@CurrentUser() user: RequestUser) {
    return this.listings.mine(user.id);
  }

  @Get(':slug/reviews')
  reviews(@Param('slug') slug: string) {
    return this.listings.reviewsFor(slug);
  }

  @Get(':slug')
  bySlug(@Param('slug') slug: string) {
    return this.listings.bySlug(slug);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  create(@CurrentUser() user: RequestUser, @Body() dto: CreateListingDto) {
    return this.listings.create(user.id, dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  update(@CurrentUser() user: RequestUser, @Param('id') id: string, @Body() dto: UpdateListingDto) {
    return this.listings.update(user.id, id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  remove(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.listings.remove(user.id, id);
  }

  @Post('reviews')
  @UseGuards(JwtAuthGuard)
  review(@CurrentUser() user: RequestUser, @Body() dto: CreateReviewDto) {
    return this.listings.createReview(user.id, dto);
  }
}

@Controller('creators')
export class CreatorsController {
  constructor(private readonly listings: ListingsService) {}

  @Get()
  top() {
    return this.listings.topSellers();
  }

  @Get(':handle')
  profile(@Param('handle') handle: string) {
    return this.listings.profile(handle);
  }
}
