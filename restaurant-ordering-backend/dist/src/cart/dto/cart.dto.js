"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CartValidationResponseDto = exports.ValidationWarning = exports.ValidationError = exports.ValidationWarningType = exports.ValidationErrorType = exports.CartResponseDto = exports.CartSummaryDto = exports.AppliedOfferResponseDto = exports.CartItemResponseDto = exports.CartModifierResponseDto = exports.CalculateGuestCartDto = exports.MergeGuestCartDto = exports.GuestCartItemDto = exports.ApplyPromoCodeDto = exports.UpdateCartItemDto = exports.AddToCartDto = void 0;
const class_validator_1 = require("class-validator");
class AddToCartDto {
    menuItemId;
    variantId;
    quantity;
    modifierIds;
    specialInstructions;
}
exports.AddToCartDto = AddToCartDto;
__decorate([
    (0, class_validator_1.IsUUID)(),
    (0, class_validator_1.IsNotEmpty)({ message: 'Menu item ID is required' }),
    __metadata("design:type", String)
], AddToCartDto.prototype, "menuItemId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], AddToCartDto.prototype, "variantId", void 0);
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1, { message: 'Quantity must be at least 1' }),
    (0, class_validator_1.Max)(99, { message: 'Quantity cannot exceed 99' }),
    __metadata("design:type", Number)
], AddToCartDto.prototype, "quantity", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.IsUUID)('4', { each: true }),
    __metadata("design:type", Array)
], AddToCartDto.prototype, "modifierIds", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], AddToCartDto.prototype, "specialInstructions", void 0);
class UpdateCartItemDto {
    quantity;
}
exports.UpdateCartItemDto = UpdateCartItemDto;
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1, { message: 'Quantity must be at least 1' }),
    (0, class_validator_1.Max)(99, { message: 'Quantity cannot exceed 99' }),
    __metadata("design:type", Number)
], UpdateCartItemDto.prototype, "quantity", void 0);
class ApplyPromoCodeDto {
    code;
}
exports.ApplyPromoCodeDto = ApplyPromoCodeDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)({ message: 'Promo code is required' }),
    __metadata("design:type", String)
], ApplyPromoCodeDto.prototype, "code", void 0);
class GuestCartItemDto {
    menuItemId;
    variantId;
    quantity;
    modifierIds;
    specialInstructions;
}
exports.GuestCartItemDto = GuestCartItemDto;
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], GuestCartItemDto.prototype, "menuItemId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], GuestCartItemDto.prototype, "variantId", void 0);
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(99),
    __metadata("design:type", Number)
], GuestCartItemDto.prototype, "quantity", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.IsUUID)('4', { each: true }),
    __metadata("design:type", Array)
], GuestCartItemDto.prototype, "modifierIds", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], GuestCartItemDto.prototype, "specialInstructions", void 0);
class MergeGuestCartDto {
    items;
}
exports.MergeGuestCartDto = MergeGuestCartDto;
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(20, { message: 'Cart cannot have more than 20 items' }),
    __metadata("design:type", Array)
], MergeGuestCartDto.prototype, "items", void 0);
class CalculateGuestCartDto {
    items;
    promoCode;
}
exports.CalculateGuestCartDto = CalculateGuestCartDto;
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(20, { message: 'Cart cannot have more than 20 items' }),
    __metadata("design:type", Array)
], CalculateGuestCartDto.prototype, "items", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CalculateGuestCartDto.prototype, "promoCode", void 0);
class CartModifierResponseDto {
    id;
    name;
    price;
    isAvailable;
}
exports.CartModifierResponseDto = CartModifierResponseDto;
class CartItemResponseDto {
    id;
    menuItem;
    variant;
    modifiers;
    quantity;
    itemTotal;
    specialInstructions;
    isAvailable;
}
exports.CartItemResponseDto = CartItemResponseDto;
class AppliedOfferResponseDto {
    id;
    code;
    description;
    discountAmount;
}
exports.AppliedOfferResponseDto = AppliedOfferResponseDto;
class CartSummaryDto {
    itemsCount;
    subtotal;
    tax;
    deliveryFee;
    discount;
    total;
    meetsMinimumOrder;
    minimumOrderValue;
    hasUnavailableItems;
}
exports.CartSummaryDto = CartSummaryDto;
class CartResponseDto {
    id;
    items;
    appliedOffer;
    summary;
    lastActivityAt;
    createdAt;
    updatedAt;
}
exports.CartResponseDto = CartResponseDto;
var ValidationErrorType;
(function (ValidationErrorType) {
    ValidationErrorType["ITEM_UNAVAILABLE"] = "ITEM_UNAVAILABLE";
    ValidationErrorType["MODIFIER_UNAVAILABLE"] = "MODIFIER_UNAVAILABLE";
    ValidationErrorType["VARIANT_UNAVAILABLE"] = "VARIANT_UNAVAILABLE";
    ValidationErrorType["BELOW_MINIMUM"] = "BELOW_MINIMUM";
    ValidationErrorType["PROMO_EXPIRED"] = "PROMO_EXPIRED";
    ValidationErrorType["PROMO_INVALID"] = "PROMO_INVALID";
    ValidationErrorType["PROMO_USAGE_EXCEEDED"] = "PROMO_USAGE_EXCEEDED";
    ValidationErrorType["PROMO_MIN_ORDER_NOT_MET"] = "PROMO_MIN_ORDER_NOT_MET";
    ValidationErrorType["CART_EMPTY"] = "CART_EMPTY";
    ValidationErrorType["EXCEEDS_MAX_ITEMS"] = "EXCEEDS_MAX_ITEMS";
})(ValidationErrorType || (exports.ValidationErrorType = ValidationErrorType = {}));
var ValidationWarningType;
(function (ValidationWarningType) {
    ValidationWarningType["PRICE_CHANGED"] = "PRICE_CHANGED";
    ValidationWarningType["PROMO_NEAR_LIMIT"] = "PROMO_NEAR_LIMIT";
})(ValidationWarningType || (exports.ValidationWarningType = ValidationWarningType = {}));
class ValidationError {
    type;
    cartItemId;
    message;
}
exports.ValidationError = ValidationError;
class ValidationWarning {
    type;
    cartItemId;
    oldPrice;
    newPrice;
    message;
}
exports.ValidationWarning = ValidationWarning;
class CartValidationResponseDto {
    isValid;
    errors;
    warnings;
    cart;
}
exports.CartValidationResponseDto = CartValidationResponseDto;
//# sourceMappingURL=cart.dto.js.map