import { CartService } from './cart.service';
import { AddToCartDto, UpdateCartItemDto, ApplyPromoCodeDto, MergeGuestCartDto, CalculateGuestCartDto, CartResponseDto, CartValidationResponseDto } from './dto/cart.dto';
export declare class CartController {
    private cartService;
    constructor(cartService: CartService);
    private readonly RESTAURANT_ID;
    getCart(user: any): Promise<CartResponseDto>;
    addToCart(user: any, dto: AddToCartDto): Promise<CartResponseDto>;
    updateCartItem(user: any, cartItemId: string, dto: UpdateCartItemDto): Promise<CartResponseDto>;
    removeCartItem(user: any, cartItemId: string): Promise<CartResponseDto>;
    clearCart(user: any): Promise<{
        message: string;
    }>;
    applyPromoCode(user: any, dto: ApplyPromoCodeDto): Promise<CartResponseDto>;
    removePromoCode(user: any): Promise<CartResponseDto>;
    mergeGuestCart(user: any, dto: MergeGuestCartDto): Promise<CartResponseDto>;
    validateCart(user: any): Promise<CartValidationResponseDto>;
    calculateGuestCart(dto: CalculateGuestCartDto): Promise<Omit<CartResponseDto, "id" | "createdAt" | "updatedAt" | "lastActivityAt">>;
}
