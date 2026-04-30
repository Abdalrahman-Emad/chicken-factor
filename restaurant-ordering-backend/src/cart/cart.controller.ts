import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { CartService } from './cart.service';
import { JwtAuthGuard, CustomerGuard } from '../auth/guards/auth.guards';
import { CurrentUser } from '../auth/decorators/auth.decorators';
import {
  AddToCartDto,
  UpdateCartItemDto,
  ApplyPromoCodeDto,
  MergeGuestCartDto,
  CalculateGuestCartDto,
  CartResponseDto,
  CartValidationResponseDto,
} from './dto/cart.dto';

@Controller('cart')
export class CartController {
  constructor(private cartService: CartService) {}

  // For now, hardcode restaurantId (same as menu controller)
  private readonly RESTAURANT_ID = process.env.RESTAURANT_ID || 'main-restaurant-id';

  // ============================================================================
  // AUTHENTICATED CART ENDPOINTS (Customer Only)
  // ============================================================================

  @Get()
  @UseGuards(JwtAuthGuard, CustomerGuard)
  @HttpCode(HttpStatus.OK)
  async getCart(@CurrentUser() user: any): Promise<CartResponseDto> {
    return this.cartService.getCart(user.userId, this.RESTAURANT_ID);
  }

  @Post('items')
  @UseGuards(JwtAuthGuard, CustomerGuard)
  @HttpCode(HttpStatus.CREATED)
  async addToCart(
    @CurrentUser() user: any,
    @Body() dto: AddToCartDto,
  ): Promise<CartResponseDto> {
    return this.cartService.addToCart(user.userId, this.RESTAURANT_ID, dto);
  }

  @Put('items/:cartItemId')
  @UseGuards(JwtAuthGuard, CustomerGuard)
  @HttpCode(HttpStatus.OK)
  async updateCartItem(
    @CurrentUser() user: any,
    @Param('cartItemId') cartItemId: string,
    @Body() dto: UpdateCartItemDto,
  ): Promise<CartResponseDto> {
    return this.cartService.updateCartItem(user.userId, this.RESTAURANT_ID, cartItemId, dto);
  }

  @Delete('items/:cartItemId')
  @UseGuards(JwtAuthGuard, CustomerGuard)
  @HttpCode(HttpStatus.OK)
  async removeCartItem(
    @CurrentUser() user: any,
    @Param('cartItemId') cartItemId: string,
  ): Promise<CartResponseDto> {
    return this.cartService.removeCartItem(user.userId, this.RESTAURANT_ID, cartItemId);
  }

  @Delete()
  @UseGuards(JwtAuthGuard, CustomerGuard)
  @HttpCode(HttpStatus.OK)
  async clearCart(@CurrentUser() user: any): Promise<{ message: string }> {
    return this.cartService.clearCart(user.userId, this.RESTAURANT_ID);
  }

  @Post('apply-promo')
  @UseGuards(JwtAuthGuard, CustomerGuard)
  @HttpCode(HttpStatus.OK)
  async applyPromoCode(
    @CurrentUser() user: any,
    @Body() dto: ApplyPromoCodeDto,
  ): Promise<CartResponseDto> {
    return this.cartService.applyPromoCode(user.userId, this.RESTAURANT_ID, dto);
  }

  @Delete('promo')
  @UseGuards(JwtAuthGuard, CustomerGuard)
  @HttpCode(HttpStatus.OK)
  async removePromoCode(@CurrentUser() user: any): Promise<CartResponseDto> {
    return this.cartService.removePromoCode(user.userId, this.RESTAURANT_ID);
  }

  @Post('merge')
  @UseGuards(JwtAuthGuard, CustomerGuard)
  @HttpCode(HttpStatus.OK)
  async mergeGuestCart(
    @CurrentUser() user: any,
    @Body() dto: MergeGuestCartDto,
  ): Promise<CartResponseDto> {
    return this.cartService.mergeGuestCart(user.userId, this.RESTAURANT_ID, dto);
  }

  @Post('validate')
  @UseGuards(JwtAuthGuard, CustomerGuard)
  @HttpCode(HttpStatus.OK)
  async validateCart(@CurrentUser() user: any): Promise<CartValidationResponseDto> {
    return this.cartService.validateCart(user.userId, this.RESTAURANT_ID);
  }

  // ============================================================================
  // PUBLIC ENDPOINTS (for guest cart calculation)
  // ============================================================================

  @Post('calculate')
  @HttpCode(HttpStatus.OK)
  async calculateGuestCart(@Body() dto: CalculateGuestCartDto) {
    return this.cartService.calculateGuestCart(this.RESTAURANT_ID, dto);
  }
}