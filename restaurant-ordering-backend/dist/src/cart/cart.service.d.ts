import { PrismaService } from '../database/prisma.service';
import { AddToCartDto, UpdateCartItemDto, ApplyPromoCodeDto, MergeGuestCartDto, CalculateGuestCartDto, CartResponseDto, CartValidationResponseDto } from './dto/cart.dto';
export declare class CartService {
    private prisma;
    constructor(prisma: PrismaService);
    getCart(userId: string, restaurantId: string): Promise<CartResponseDto>;
    addToCart(userId: string, restaurantId: string, dto: AddToCartDto): Promise<CartResponseDto>;
    private refreshCart;
    updateCartItem(userId: string, restaurantId: string, cartItemId: string, dto: UpdateCartItemDto): Promise<CartResponseDto>;
    removeCartItem(userId: string, restaurantId: string, cartItemId: string): Promise<CartResponseDto>;
    clearCart(userId: string, restaurantId: string): Promise<{
        message: string;
    }>;
    applyPromoCode(userId: string, restaurantId: string, dto: ApplyPromoCodeDto): Promise<CartResponseDto>;
    removePromoCode(userId: string, restaurantId: string): Promise<CartResponseDto>;
    mergeGuestCart(userId: string, restaurantId: string, dto: MergeGuestCartDto): Promise<CartResponseDto>;
    validateCart(userId: string, restaurantId: string): Promise<CartValidationResponseDto>;
    calculateGuestCart(restaurantId: string, dto: CalculateGuestCartDto): Promise<Omit<CartResponseDto, 'id' | 'lastActivityAt' | 'createdAt' | 'updatedAt'>>;
    private formatCartResponse;
    private findDuplicateCartItem;
    cleanupExpiredCarts(): Promise<number>;
}
