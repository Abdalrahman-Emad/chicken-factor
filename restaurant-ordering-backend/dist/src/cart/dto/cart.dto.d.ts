export declare class AddToCartDto {
    menuItemId: string;
    variantId?: string;
    quantity: number;
    modifierIds?: string[];
    specialInstructions?: string;
}
export declare class UpdateCartItemDto {
    quantity: number;
}
export declare class ApplyPromoCodeDto {
    code: string;
}
export declare class GuestCartItemDto {
    menuItemId: string;
    variantId?: string;
    quantity: number;
    modifierIds?: string[];
    specialInstructions?: string;
}
export declare class MergeGuestCartDto {
    items: GuestCartItemDto[];
}
export declare class CalculateGuestCartDto {
    items: GuestCartItemDto[];
    promoCode?: string;
}
export declare class CartModifierResponseDto {
    id: string;
    name: string;
    price: number;
    isAvailable: boolean;
}
export declare class CartItemResponseDto {
    id: string;
    menuItem: {
        id: string;
        name: string;
        price: number;
        image: string | null;
        isAvailable: boolean;
    };
    variant: {
        id: string;
        name: string;
        priceModifier: number;
        isAvailable: boolean;
    } | null;
    modifiers: CartModifierResponseDto[];
    quantity: number;
    itemTotal: number;
    specialInstructions: string | null;
    isAvailable: boolean;
}
export declare class AppliedOfferResponseDto {
    id: string;
    code: string;
    description: string;
    discountAmount: number;
}
export declare class CartSummaryDto {
    itemsCount: number;
    subtotal: number;
    tax: number;
    deliveryFee: number;
    discount: number;
    total: number;
    meetsMinimumOrder: boolean;
    minimumOrderValue: number;
    hasUnavailableItems: boolean;
}
export declare class CartResponseDto {
    id: string;
    items: CartItemResponseDto[];
    appliedOffer: AppliedOfferResponseDto | null;
    summary: CartSummaryDto;
    lastActivityAt: Date;
    createdAt: Date;
    updatedAt: Date;
}
export declare enum ValidationErrorType {
    ITEM_UNAVAILABLE = "ITEM_UNAVAILABLE",
    MODIFIER_UNAVAILABLE = "MODIFIER_UNAVAILABLE",
    VARIANT_UNAVAILABLE = "VARIANT_UNAVAILABLE",
    BELOW_MINIMUM = "BELOW_MINIMUM",
    PROMO_EXPIRED = "PROMO_EXPIRED",
    PROMO_INVALID = "PROMO_INVALID",
    PROMO_USAGE_EXCEEDED = "PROMO_USAGE_EXCEEDED",
    PROMO_MIN_ORDER_NOT_MET = "PROMO_MIN_ORDER_NOT_MET",
    CART_EMPTY = "CART_EMPTY",
    EXCEEDS_MAX_ITEMS = "EXCEEDS_MAX_ITEMS"
}
export declare enum ValidationWarningType {
    PRICE_CHANGED = "PRICE_CHANGED",
    PROMO_NEAR_LIMIT = "PROMO_NEAR_LIMIT"
}
export declare class ValidationError {
    type: ValidationErrorType;
    cartItemId?: string;
    message: string;
}
export declare class ValidationWarning {
    type: ValidationWarningType;
    cartItemId?: string;
    oldPrice?: number;
    newPrice?: number;
    message: string;
}
export declare class CartValidationResponseDto {
    isValid: boolean;
    errors: ValidationError[];
    warnings: ValidationWarning[];
    cart: CartResponseDto;
}
