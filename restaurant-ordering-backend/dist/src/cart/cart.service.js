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
exports.CartService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../database/prisma.service");
const cart_dto_1 = require("./dto/cart.dto");
const MAX_CART_ITEMS = 20;
const CART_EXPIRY_DAYS = 7;
let CartService = class CartService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async getCart(userId, restaurantId) {
        let cart = await this.prisma.cart.findUnique({
            where: { userId },
            include: {
                items: {
                    include: {
                        menuItem: true,
                        variant: true,
                        modifiers: {
                            include: {
                                modifier: true,
                            },
                        },
                    },
                },
                offer: true,
            },
        });
        if (!cart) {
            cart = await this.prisma.cart.create({
                data: { userId },
                include: {
                    items: {
                        include: {
                            menuItem: true,
                            variant: true,
                            modifiers: {
                                include: {
                                    modifier: true,
                                },
                            },
                        },
                    },
                    offer: true,
                },
            });
        }
        await this.prisma.cart.update({
            where: { id: cart.id },
            data: { lastActivityAt: new Date() },
        });
        return this.formatCartResponse(cart, restaurantId);
    }
    async addToCart(userId, restaurantId, dto) {
        const menuItem = await this.prisma.menuItem.findFirst({
            where: {
                id: dto.menuItemId,
                restaurantId,
            },
            include: {
                menuItemModifiers: {
                    include: {
                        modifier: true,
                    },
                },
            },
        });
        if (!menuItem) {
            throw new common_1.NotFoundException('Menu item not found');
        }
        if (!menuItem.isAvailable) {
            throw new common_1.BadRequestException('Menu item is currently unavailable');
        }
        let variant = null;
        if (dto.variantId) {
            const foundVariant = await this.prisma.itemVariant.findFirst({
                where: {
                    id: dto.variantId,
                    menuItemId: dto.menuItemId,
                },
            });
            if (!foundVariant) {
                throw new common_1.NotFoundException('Variant not found for this menu item');
            }
            variant = foundVariant;
            if (!variant.isAvailable) {
                throw new common_1.BadRequestException('Selected variant is currently unavailable');
            }
        }
        const validModifierIds = menuItem.menuItemModifiers.map((mim) => mim.modifier.id);
        if (dto.modifierIds && dto.modifierIds.length > 0) {
            const invalidModifiers = dto.modifierIds.filter((id) => !validModifierIds.includes(id));
            if (invalidModifiers.length > 0) {
                throw new common_1.BadRequestException('One or more modifiers are not available for this item');
            }
            const modifiers = await this.prisma.modifier.findMany({
                where: {
                    id: { in: dto.modifierIds },
                },
            });
            const unavailableModifiers = modifiers.filter((m) => !m.isAvailable);
            if (unavailableModifiers.length > 0) {
                throw new common_1.BadRequestException(`Modifier "${unavailableModifiers[0].name}" is currently unavailable`);
            }
        }
        let cart = await this.prisma.cart.findUnique({
            where: { userId },
            include: {
                items: {
                    include: {
                        modifiers: true,
                    },
                },
            },
        });
        if (!cart) {
            cart = await this.prisma.cart.create({
                data: { userId },
                include: {
                    items: {
                        include: {
                            modifiers: true,
                        },
                    },
                },
            });
        }
        if (cart.items.length >= MAX_CART_ITEMS) {
            throw new common_1.ConflictException(`Cart cannot have more than ${MAX_CART_ITEMS} items`);
        }
        const existingItem = this.findDuplicateCartItem(cart.items, dto.menuItemId, dto.variantId || null, dto.modifierIds || [], dto.specialInstructions || null);
        if (existingItem) {
            const newQuantity = existingItem.quantity + dto.quantity;
            if (newQuantity > 99) {
                throw new common_1.BadRequestException('Cart item quantity cannot exceed 99');
            }
            await this.prisma.cartItem.update({
                where: { id: existingItem.id },
                data: {
                    quantity: newQuantity,
                    updatedAt: new Date(),
                },
            });
        }
        else {
            const cartItem = await this.prisma.cartItem.create({
                data: {
                    cartId: cart.id,
                    menuItemId: dto.menuItemId,
                    variantId: dto.variantId || null,
                    quantity: dto.quantity,
                    specialInstructions: dto.specialInstructions || null,
                },
            });
            if (dto.modifierIds && dto.modifierIds.length > 0) {
                await this.prisma.cartItemModifier.createMany({
                    data: dto.modifierIds.map((modifierId) => ({
                        cartItemId: cartItem.id,
                        modifierId,
                    })),
                });
            }
        }
        return this.refreshCart(userId, cart.id, restaurantId);
    }
    async refreshCart(userId, cartId, restaurantId) {
        const cart = await this.prisma.cart.findUnique({
            where: { id: cartId },
            include: {
                items: {
                    include: {
                        menuItem: true,
                        variant: true,
                        modifiers: {
                            include: {
                                modifier: true,
                            },
                        },
                    },
                },
                offer: true,
            },
        });
        if (!cart) {
            throw new common_1.NotFoundException('Cart not found');
        }
        await this.prisma.cart.update({
            where: { id: cartId },
            data: { lastActivityAt: new Date() },
        });
        return this.formatCartResponse(cart, restaurantId);
    }
    async updateCartItem(userId, restaurantId, cartItemId, dto) {
        if (dto.quantity < 1) {
            throw new common_1.BadRequestException('Quantity must be at least 1');
        }
        if (dto.quantity > 99) {
            throw new common_1.BadRequestException('Quantity cannot exceed 99');
        }
        const cartItem = await this.prisma.cartItem.findFirst({
            where: {
                id: cartItemId,
                cart: {
                    userId,
                },
            },
            include: {
                menuItem: true,
            },
        });
        if (!cartItem) {
            throw new common_1.NotFoundException('Cart item not found');
        }
        if (!cartItem.menuItem.isAvailable) {
            throw new common_1.BadRequestException('This item is no longer available');
        }
        await this.prisma.cartItem.update({
            where: { id: cartItemId },
            data: {
                quantity: dto.quantity,
                updatedAt: new Date(),
            },
        });
        await this.prisma.cart.update({
            where: { id: cartItem.cartId },
            data: { lastActivityAt: new Date() },
        });
        return this.getCart(userId, restaurantId);
    }
    async removeCartItem(userId, restaurantId, cartItemId) {
        const cartItem = await this.prisma.cartItem.findFirst({
            where: {
                id: cartItemId,
                cart: {
                    userId,
                },
            },
        });
        if (!cartItem) {
            throw new common_1.NotFoundException('Cart item not found');
        }
        await this.prisma.cartItem.delete({
            where: { id: cartItemId },
        });
        await this.prisma.cart.update({
            where: { id: cartItem.cartId },
            data: { lastActivityAt: new Date() },
        });
        return this.getCart(userId, restaurantId);
    }
    async clearCart(userId, restaurantId) {
        const cart = await this.prisma.cart.findUnique({
            where: { userId },
        });
        if (cart) {
            await this.prisma.cartItem.deleteMany({
                where: { cartId: cart.id },
            });
            await this.prisma.cart.update({
                where: { id: cart.id },
                data: {
                    offerId: null,
                    lastActivityAt: new Date(),
                },
            });
        }
        return { message: 'Cart cleared successfully' };
    }
    async applyPromoCode(userId, restaurantId, dto) {
        const cart = await this.getCart(userId, restaurantId);
        if (cart.items.length === 0) {
            throw new common_1.BadRequestException('Cannot apply promo code to empty cart');
        }
        const offer = await this.prisma.offer.findFirst({
            where: {
                code: dto.code.toUpperCase(),
                restaurantId,
            },
        });
        if (!offer) {
            throw new common_1.NotFoundException('Promo code not found');
        }
        const now = new Date();
        if (!offer.isActive) {
            throw new common_1.BadRequestException('Promo code is no longer active');
        }
        if (offer.validFrom > now) {
            throw new common_1.BadRequestException('Promo code is not yet valid');
        }
        if (offer.validUntil < now) {
            throw new common_1.BadRequestException('Promo code has expired');
        }
        if (offer.usageLimit && offer.usageCount >= offer.usageLimit) {
            throw new common_1.BadRequestException('Promo code usage limit exceeded');
        }
        if (offer.minimumOrderValue && cart.summary.subtotal < offer.minimumOrderValue.toNumber()) {
            throw new common_1.BadRequestException(`Minimum order value of ${offer.minimumOrderValue.toNumber()} EGP required for this promo code`);
        }
        await this.prisma.cart.update({
            where: { userId },
            data: {
                offerId: offer.id,
                lastActivityAt: new Date(),
            },
        });
        return this.getCart(userId, restaurantId);
    }
    async removePromoCode(userId, restaurantId) {
        await this.prisma.cart.update({
            where: { userId },
            data: {
                offerId: null,
                lastActivityAt: new Date(),
            },
        });
        return this.getCart(userId, restaurantId);
    }
    async mergeGuestCart(userId, restaurantId, dto) {
        for (const guestItem of dto.items) {
            try {
                await this.addToCart(userId, restaurantId, {
                    menuItemId: guestItem.menuItemId,
                    variantId: guestItem.variantId,
                    quantity: guestItem.quantity,
                    modifierIds: guestItem.modifierIds,
                    specialInstructions: guestItem.specialInstructions,
                });
            }
            catch (error) {
                console.warn(`Failed to merge guest cart item: ${error.message}`);
            }
        }
        return this.getCart(userId, restaurantId);
    }
    async validateCart(userId, restaurantId) {
        const cart = await this.getCart(userId, restaurantId);
        const errors = [];
        const warnings = [];
        if (cart.items.length === 0) {
            errors.push({
                type: cart_dto_1.ValidationErrorType.CART_EMPTY,
                message: 'Your cart is empty',
            });
        }
        if (cart.summary.hasUnavailableItems) {
            cart.items.forEach((item) => {
                if (!item.isAvailable) {
                    errors.push({
                        type: cart_dto_1.ValidationErrorType.ITEM_UNAVAILABLE,
                        cartItemId: item.id,
                        message: `"${item.menuItem.name}" is currently unavailable`,
                    });
                }
            });
        }
        if (!cart.summary.meetsMinimumOrder) {
            const remaining = cart.summary.minimumOrderValue - cart.summary.subtotal;
            errors.push({
                type: cart_dto_1.ValidationErrorType.BELOW_MINIMUM,
                message: `Minimum order value is ${cart.summary.minimumOrderValue} EGP. Add ${remaining.toFixed(2)} EGP more.`,
            });
        }
        if (cart.appliedOffer) {
            const offer = await this.prisma.offer.findUnique({
                where: { id: cart.appliedOffer.id },
            });
            const now = new Date();
            if (!offer || !offer.isActive) {
                errors.push({
                    type: cart_dto_1.ValidationErrorType.PROMO_INVALID,
                    message: 'Applied promo code is no longer valid',
                });
            }
            else {
                if (offer.validUntil < now) {
                    errors.push({
                        type: cart_dto_1.ValidationErrorType.PROMO_EXPIRED,
                        message: `Promo code "${offer.code}" has expired`,
                    });
                }
                if (offer.usageLimit && offer.usageCount >= offer.usageLimit) {
                    errors.push({
                        type: cart_dto_1.ValidationErrorType.PROMO_USAGE_EXCEEDED,
                        message: `Promo code "${offer.code}" usage limit exceeded`,
                    });
                }
                if (offer.minimumOrderValue && cart.summary.subtotal < offer.minimumOrderValue.toNumber()) {
                    errors.push({
                        type: cart_dto_1.ValidationErrorType.PROMO_MIN_ORDER_NOT_MET,
                        message: `Minimum order of ${offer.minimumOrderValue.toNumber()} EGP required for this promo code`,
                    });
                }
                if (offer.usageLimit && offer.usageCount >= offer.usageLimit - 5) {
                    warnings.push({
                        type: cart_dto_1.ValidationWarningType.PROMO_NEAR_LIMIT,
                        message: `Promo code "${offer.code}" is almost at usage limit`,
                    });
                }
            }
        }
        return {
            isValid: errors.length === 0,
            errors,
            warnings,
            cart,
        };
    }
    async calculateGuestCart(restaurantId, dto) {
        const items = [];
        const restaurant = await this.prisma.restaurant.findUnique({
            where: { id: restaurantId },
        });
        if (!restaurant) {
            throw new common_1.NotFoundException('Restaurant not found');
        }
        for (const guestItem of dto.items) {
            const menuItem = await this.prisma.menuItem.findFirst({
                where: {
                    id: guestItem.menuItemId,
                    restaurantId,
                },
            });
            if (!menuItem)
                continue;
            let variant = null;
            if (guestItem.variantId) {
                const foundVariant = await this.prisma.itemVariant.findUnique({
                    where: { id: guestItem.variantId },
                });
                variant = foundVariant;
            }
            const modifiers = [];
            if (guestItem.modifierIds && guestItem.modifierIds.length > 0) {
                const fetchedModifiers = await this.prisma.modifier.findMany({
                    where: {
                        id: { in: guestItem.modifierIds },
                    },
                });
                modifiers.push(...fetchedModifiers);
            }
            const basePrice = menuItem.price.toNumber();
            const variantPrice = variant ? variant.priceModifier.toNumber() : 0;
            const modifiersTotal = modifiers.reduce((sum, m) => sum + m.price.toNumber(), 0);
            const itemTotal = (basePrice + variantPrice + modifiersTotal) * guestItem.quantity;
            const cartModifiers = modifiers.map((m) => ({
                id: m.id,
                name: m.name,
                price: m.price.toNumber(),
                isAvailable: m.isAvailable,
            }));
            items.push({
                id: `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
                menuItem: {
                    id: menuItem.id,
                    name: menuItem.name,
                    price: basePrice,
                    image: menuItem.image,
                    isAvailable: menuItem.isAvailable,
                },
                variant: variant
                    ? {
                        id: variant.id,
                        name: variant.name,
                        priceModifier: variantPrice,
                        isAvailable: variant.isAvailable,
                    }
                    : null,
                modifiers: cartModifiers,
                quantity: guestItem.quantity,
                itemTotal,
                specialInstructions: guestItem.specialInstructions || null,
                isAvailable: menuItem.isAvailable &&
                    (!variant || variant.isAvailable) &&
                    modifiers.every((m) => m.isAvailable),
            });
        }
        const subtotal = items.reduce((sum, item) => sum + item.itemTotal, 0);
        const tax = subtotal * restaurant.taxRate.toNumber();
        const deliveryFee = restaurant.deliveryFee.toNumber();
        let discount = 0;
        let appliedOffer = null;
        if (dto.promoCode) {
            const offer = await this.prisma.offer.findFirst({
                where: {
                    code: dto.promoCode.toUpperCase(),
                    restaurantId,
                    isActive: true,
                },
            });
            if (offer) {
                const now = new Date();
                const isValid = offer.validFrom <= now &&
                    offer.validUntil >= now &&
                    (!offer.usageLimit || offer.usageCount < offer.usageLimit) &&
                    (!offer.minimumOrderValue || subtotal >= offer.minimumOrderValue.toNumber());
                if (isValid) {
                    if (offer.discountType === 'PERCENTAGE') {
                        discount = subtotal * (offer.discountValue.toNumber() / 100);
                        if (offer.maxDiscountAmount) {
                            discount = Math.min(discount, offer.maxDiscountAmount.toNumber());
                        }
                    }
                    else {
                        discount = offer.discountValue.toNumber();
                    }
                    appliedOffer = {
                        id: offer.id,
                        code: offer.code,
                        description: offer.description,
                        discountAmount: discount,
                    };
                }
            }
        }
        const total = subtotal + tax + deliveryFee - discount;
        return {
            items,
            appliedOffer,
            summary: {
                itemsCount: items.reduce((sum, item) => sum + item.quantity, 0),
                subtotal,
                tax,
                deliveryFee,
                discount,
                total,
                meetsMinimumOrder: subtotal >= restaurant.minimumOrderValue.toNumber(),
                minimumOrderValue: restaurant.minimumOrderValue.toNumber(),
                hasUnavailableItems: items.some((item) => !item.isAvailable),
            },
        };
    }
    async formatCartResponse(cart, restaurantId) {
        const restaurant = await this.prisma.restaurant.findUnique({
            where: { id: restaurantId },
        });
        if (!restaurant) {
            throw new common_1.NotFoundException('Restaurant not found');
        }
        const items = cart.items.map((item) => {
            const basePrice = item.menuItem.price.toNumber();
            const variantPrice = item.variant ? item.variant.priceModifier.toNumber() : 0;
            const modifiersTotal = item.modifiers.reduce((sum, cm) => sum + cm.modifier.price.toNumber(), 0);
            const itemTotal = (basePrice + variantPrice + modifiersTotal) * item.quantity;
            const isAvailable = item.menuItem.isAvailable &&
                (!item.variant || item.variant.isAvailable) &&
                item.modifiers.every((cm) => cm.modifier.isAvailable);
            return {
                id: item.id,
                menuItem: {
                    id: item.menuItem.id,
                    name: item.menuItem.name,
                    price: basePrice,
                    image: item.menuItem.image,
                    isAvailable: item.menuItem.isAvailable,
                },
                variant: item.variant
                    ? {
                        id: item.variant.id,
                        name: item.variant.name,
                        priceModifier: variantPrice,
                        isAvailable: item.variant.isAvailable,
                    }
                    : null,
                modifiers: item.modifiers.map((cm) => ({
                    id: cm.modifier.id,
                    name: cm.modifier.name,
                    price: cm.modifier.price.toNumber(),
                    isAvailable: cm.modifier.isAvailable,
                })),
                quantity: item.quantity,
                itemTotal,
                specialInstructions: item.specialInstructions,
                isAvailable,
            };
        });
        const subtotal = items.reduce((sum, item) => sum + item.itemTotal, 0);
        const tax = subtotal * restaurant.taxRate.toNumber();
        const deliveryFee = restaurant.deliveryFee.toNumber();
        let discount = 0;
        let appliedOffer = null;
        if (cart.offer) {
            if (cart.offer.discountType === 'PERCENTAGE') {
                discount = subtotal * (cart.offer.discountValue.toNumber() / 100);
                if (cart.offer.maxDiscountAmount) {
                    discount = Math.min(discount, cart.offer.maxDiscountAmount.toNumber());
                }
            }
            else {
                discount = cart.offer.discountValue.toNumber();
            }
            appliedOffer = {
                id: cart.offer.id,
                code: cart.offer.code,
                description: cart.offer.description,
                discountAmount: discount,
            };
        }
        const total = subtotal + tax + deliveryFee - discount;
        return {
            id: cart.id,
            items,
            appliedOffer,
            summary: {
                itemsCount: items.reduce((sum, item) => sum + item.quantity, 0),
                subtotal,
                tax,
                deliveryFee,
                discount,
                total,
                meetsMinimumOrder: subtotal >= restaurant.minimumOrderValue.toNumber(),
                minimumOrderValue: restaurant.minimumOrderValue.toNumber(),
                hasUnavailableItems: items.some((item) => !item.isAvailable),
            },
            lastActivityAt: cart.lastActivityAt,
            createdAt: cart.createdAt,
            updatedAt: cart.updatedAt,
        };
    }
    findDuplicateCartItem(cartItems, menuItemId, variantId, modifierIds, specialInstructions) {
        return cartItems.find((item) => {
            if (item.menuItemId !== menuItemId)
                return false;
            if (item.variantId !== variantId)
                return false;
            if (item.specialInstructions !== specialInstructions)
                return false;
            const itemModifierIds = item.modifiers.map((m) => m.modifierId || m.modifier?.id).filter(Boolean).sort();
            const searchModifierIds = [...modifierIds].sort();
            if (itemModifierIds.length !== searchModifierIds.length)
                return false;
            return itemModifierIds.every((id, index) => id === searchModifierIds[index]);
        });
    }
    async cleanupExpiredCarts() {
        const expiryDate = new Date();
        expiryDate.setDate(expiryDate.getDate() - CART_EXPIRY_DAYS);
        const expiredCarts = await this.prisma.cart.findMany({
            where: {
                lastActivityAt: {
                    lt: expiryDate,
                },
            },
        });
        for (const cart of expiredCarts) {
            await this.prisma.cartItem.deleteMany({
                where: { cartId: cart.id },
            });
            await this.prisma.cart.update({
                where: { id: cart.id },
                data: {
                    offerId: null,
                    lastActivityAt: new Date(),
                },
            });
        }
        console.log(`🧹 Cleaned up ${expiredCarts.length} expired carts`);
        return expiredCarts.length;
    }
};
exports.CartService = CartService;
exports.CartService = CartService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], CartService);
//# sourceMappingURL=cart.service.js.map