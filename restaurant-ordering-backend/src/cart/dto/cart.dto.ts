import { IsNotEmpty, IsUUID, IsInt, Min, Max, IsOptional, IsString, IsArray, ArrayMaxSize } from 'class-validator';

// ============================================================================
// ADD TO CART
// ============================================================================

export class AddToCartDto {
  @IsUUID()
  @IsNotEmpty({ message: 'Menu item ID is required' })
  menuItemId: string;

  @IsOptional()
  @IsUUID()
  variantId?: string;

  @IsInt()
  @Min(1, { message: 'Quantity must be at least 1' })
  @Max(99, { message: 'Quantity cannot exceed 99' })
  quantity: number;

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  modifierIds?: string[];

  @IsOptional()
  @IsString()
  specialInstructions?: string;
}

// ============================================================================
// UPDATE CART ITEM
// ============================================================================

export class UpdateCartItemDto {
  @IsInt()
  @Min(1, { message: 'Quantity must be at least 1' })
  @Max(99, { message: 'Quantity cannot exceed 99' })
  quantity: number;
}

// ============================================================================
// APPLY PROMO CODE
// ============================================================================

export class ApplyPromoCodeDto {
  @IsString()
  @IsNotEmpty({ message: 'Promo code is required' })
  code: string;
}

// ============================================================================
// GUEST CART (for merging or calculation)
// ============================================================================

export class GuestCartItemDto {
  @IsUUID()
  menuItemId: string;

  @IsOptional()
  @IsUUID()
  variantId?: string;

  @IsInt()
  @Min(1)
  @Max(99)
  quantity: number;

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  modifierIds?: string[];

  @IsOptional()
  @IsString()
  specialInstructions?: string;
}

export class MergeGuestCartDto {
  @IsArray()
  @ArrayMaxSize(20, { message: 'Cart cannot have more than 20 items' })
  items: GuestCartItemDto[];
}

export class CalculateGuestCartDto {
  @IsArray()
  @ArrayMaxSize(20, { message: 'Cart cannot have more than 20 items' })
  items: GuestCartItemDto[];

  @IsOptional()
  @IsString()
  promoCode?: string;
}

// ============================================================================
// RESPONSE DTOs
// ============================================================================

export class CartModifierResponseDto {
  id: string;
  name: string;
  price: number;
  isAvailable: boolean;
}

export class CartItemResponseDto {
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
  itemTotal: number; // Calculated: (price + variant + modifiers) * quantity
  specialInstructions: string | null;
  isAvailable: boolean; // True if all parts are available
}

export class AppliedOfferResponseDto {
  id: string;
  code: string;
  description: string;
  discountAmount: number;
}

export class CartSummaryDto {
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

export class CartResponseDto {
  id: string;
  items: CartItemResponseDto[];
  appliedOffer: AppliedOfferResponseDto | null;
  summary: CartSummaryDto;
  lastActivityAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

// ============================================================================
// VALIDATION RESPONSE
// ============================================================================

export enum ValidationErrorType {
  ITEM_UNAVAILABLE = 'ITEM_UNAVAILABLE',
  MODIFIER_UNAVAILABLE = 'MODIFIER_UNAVAILABLE',
  VARIANT_UNAVAILABLE = 'VARIANT_UNAVAILABLE',
  BELOW_MINIMUM = 'BELOW_MINIMUM',
  PROMO_EXPIRED = 'PROMO_EXPIRED',
  PROMO_INVALID = 'PROMO_INVALID',
  PROMO_USAGE_EXCEEDED = 'PROMO_USAGE_EXCEEDED',
  PROMO_MIN_ORDER_NOT_MET = 'PROMO_MIN_ORDER_NOT_MET',
  CART_EMPTY = 'CART_EMPTY',
  EXCEEDS_MAX_ITEMS = 'EXCEEDS_MAX_ITEMS',
}

export enum ValidationWarningType {
  PRICE_CHANGED = 'PRICE_CHANGED',
  PROMO_NEAR_LIMIT = 'PROMO_NEAR_LIMIT',
}

export class ValidationError {
  type: ValidationErrorType;
  cartItemId?: string;
  message: string;
}

export class ValidationWarning {
  type: ValidationWarningType;
  cartItemId?: string;
  oldPrice?: number;
  newPrice?: number;
  message: string;
}

export class CartValidationResponseDto {
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
  cart: CartResponseDto;
}