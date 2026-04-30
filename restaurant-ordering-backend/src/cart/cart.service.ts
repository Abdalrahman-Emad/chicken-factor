import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import {
  AddToCartDto,
  UpdateCartItemDto,
  ApplyPromoCodeDto,
  MergeGuestCartDto,
  CalculateGuestCartDto,
  CartResponseDto,
  CartValidationResponseDto,
  ValidationError,
  ValidationWarning,
  ValidationErrorType,
  ValidationWarningType,
  GuestCartItemDto,
  CartItemResponseDto,
  CartModifierResponseDto,
} from './dto/cart.dto';
import { ItemVariant, Modifier, MenuItem, Offer } from '@prisma/client';

const MAX_CART_ITEMS = 20;
const CART_EXPIRY_DAYS = 7;

@Injectable()
export class CartService {
  constructor(private prisma: PrismaService) {}

  // ============================================================================
  // GET CART
  // ============================================================================

  async getCart(userId: string, restaurantId: string): Promise<CartResponseDto> {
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

    // Create cart if doesn't exist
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

    // Update last activity
    await this.prisma.cart.update({
      where: { id: cart.id },
      data: { lastActivityAt: new Date() },
    });

    return this.formatCartResponse(cart, restaurantId);
  }

  // ============================================================================
  // ADD TO CART
  // ============================================================================

  async addToCart(
    userId: string,
    restaurantId: string,
    dto: AddToCartDto,
  ): Promise<CartResponseDto> {
    // Validate menu item exists and is available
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
      throw new NotFoundException('Menu item not found');
    }

    if (!menuItem.isAvailable) {
      throw new BadRequestException('Menu item is currently unavailable');
    }

    // Validate variant if provided
    let variant: ItemVariant | null = null;
    if (dto.variantId) {
      const foundVariant = await this.prisma.itemVariant.findFirst({
        where: {
          id: dto.variantId,
          menuItemId: dto.menuItemId,
        },
      });

      if (!foundVariant) {
        throw new NotFoundException('Variant not found for this menu item');
      }

      variant = foundVariant;

      if (!variant.isAvailable) {
        throw new BadRequestException('Selected variant is currently unavailable');
      }
    }

    // Validate modifiers if provided
    const validModifierIds = menuItem.menuItemModifiers.map((mim) => mim.modifier.id);
    if (dto.modifierIds && dto.modifierIds.length > 0) {
      const invalidModifiers = dto.modifierIds.filter((id) => !validModifierIds.includes(id));
      if (invalidModifiers.length > 0) {
        throw new BadRequestException('One or more modifiers are not available for this item');
      }

      // Check modifier availability
      const modifiers = await this.prisma.modifier.findMany({
        where: {
          id: { in: dto.modifierIds },
        },
      });

      const unavailableModifiers = modifiers.filter((m) => !m.isAvailable);
      if (unavailableModifiers.length > 0) {
        throw new BadRequestException(
          `Modifier "${unavailableModifiers[0].name}" is currently unavailable`,
        );
      }
    }

    // Get or create cart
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

    // Check max items limit
    if (cart.items.length >= MAX_CART_ITEMS) {
      throw new ConflictException(`Cart cannot have more than ${MAX_CART_ITEMS} items`);
    }

    // Check for duplicate cart item
    const existingItem = this.findDuplicateCartItem(
      cart.items,
      dto.menuItemId,
      dto.variantId || null,
      dto.modifierIds || [],
      dto.specialInstructions || null,
    );

    if (existingItem) {
      const newQuantity = existingItem.quantity + dto.quantity;
      if (newQuantity > 99) {
        throw new BadRequestException('Cart item quantity cannot exceed 99');
      }

      await this.prisma.cartItem.update({
        where: { id: existingItem.id },
        data: {
          quantity: newQuantity,
          updatedAt: new Date(),
        },
      });
    } else {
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

  private async refreshCart(userId: string, cartId: string, restaurantId: string): Promise<CartResponseDto> {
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
      throw new NotFoundException('Cart not found');
    }

    await this.prisma.cart.update({
      where: { id: cartId },
      data: { lastActivityAt: new Date() },
    });

    return this.formatCartResponse(cart, restaurantId);
  }

  // ============================================================================
  // UPDATE CART ITEM
  // ============================================================================

  async updateCartItem(
    userId: string,
    restaurantId: string,
    cartItemId: string,
    dto: UpdateCartItemDto,
  ): Promise<CartResponseDto> {
    // Validate quantity
    if (dto.quantity < 1) {
      throw new BadRequestException('Quantity must be at least 1');
    }
    
    if (dto.quantity > 99) {
      throw new BadRequestException('Quantity cannot exceed 99');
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
      throw new NotFoundException('Cart item not found');
    }

    if (!cartItem.menuItem.isAvailable) {
      throw new BadRequestException('This item is no longer available');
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

  // ============================================================================
  // REMOVE CART ITEM
  // ============================================================================

  async removeCartItem(
    userId: string,
    restaurantId: string,
    cartItemId: string,
  ): Promise<CartResponseDto> {
    const cartItem = await this.prisma.cartItem.findFirst({
      where: {
        id: cartItemId,
        cart: {
          userId,
        },
      },
    });

    if (!cartItem) {
      throw new NotFoundException('Cart item not found');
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

  // ============================================================================
  // CLEAR CART
  // ============================================================================

  async clearCart(userId: string, restaurantId: string): Promise<{ message: string }> {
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

  // ============================================================================
  // APPLY PROMO CODE
  // ============================================================================

  async applyPromoCode(
    userId: string,
    restaurantId: string,
    dto: ApplyPromoCodeDto,
  ): Promise<CartResponseDto> {
    const cart = await this.getCart(userId, restaurantId);

    if (cart.items.length === 0) {
      throw new BadRequestException('Cannot apply promo code to empty cart');
    }

    const offer = await this.prisma.offer.findFirst({
      where: {
        code: dto.code.toUpperCase(),
        restaurantId,
      },
    });

    if (!offer) {
      throw new NotFoundException('Promo code not found');
    }

    const now = new Date();

    if (!offer.isActive) {
      throw new BadRequestException('Promo code is no longer active');
    }

    if (offer.validFrom > now) {
      throw new BadRequestException('Promo code is not yet valid');
    }

    if (offer.validUntil < now) {
      throw new BadRequestException('Promo code has expired');
    }

    if (offer.usageLimit && offer.usageCount >= offer.usageLimit) {
      throw new BadRequestException('Promo code usage limit exceeded');
    }

    if (offer.minimumOrderValue && cart.summary.subtotal < offer.minimumOrderValue.toNumber()) {
      throw new BadRequestException(
        `Minimum order value of ${offer.minimumOrderValue.toNumber()} EGP required for this promo code`,
      );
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

  // ============================================================================
  // REMOVE PROMO CODE
  // ============================================================================

  async removePromoCode(userId: string, restaurantId: string): Promise<CartResponseDto> {
    await this.prisma.cart.update({
      where: { userId },
      data: {
        offerId: null,
        lastActivityAt: new Date(),
      },
    });

    return this.getCart(userId, restaurantId);
  }

  // ============================================================================
  // MERGE GUEST CART (on login/register)
  // ============================================================================

  async mergeGuestCart(
    userId: string,
    restaurantId: string,
    dto: MergeGuestCartDto,
  ): Promise<CartResponseDto> {
    for (const guestItem of dto.items) {
      try {
        await this.addToCart(userId, restaurantId, {
          menuItemId: guestItem.menuItemId,
          variantId: guestItem.variantId,
          quantity: guestItem.quantity,
          modifierIds: guestItem.modifierIds,
          specialInstructions: guestItem.specialInstructions,
        });
      } catch (error: any) {
        console.warn(`Failed to merge guest cart item: ${error.message}`);
      }
    }

    return this.getCart(userId, restaurantId);
  }

  // ============================================================================
  // VALIDATE CART (pre-checkout)
  // ============================================================================

  async validateCart(userId: string, restaurantId: string): Promise<CartValidationResponseDto> {
    const cart = await this.getCart(userId, restaurantId);

    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    if (cart.items.length === 0) {
      errors.push({
        type: ValidationErrorType.CART_EMPTY,
        message: 'Your cart is empty',
      });
    }

    if (cart.summary.hasUnavailableItems) {
      cart.items.forEach((item) => {
        if (!item.isAvailable) {
          errors.push({
            type: ValidationErrorType.ITEM_UNAVAILABLE,
            cartItemId: item.id,
            message: `"${item.menuItem.name}" is currently unavailable`,
          });
        }
      });
    }

    if (!cart.summary.meetsMinimumOrder) {
      const remaining = cart.summary.minimumOrderValue - cart.summary.subtotal;
      errors.push({
        type: ValidationErrorType.BELOW_MINIMUM,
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
          type: ValidationErrorType.PROMO_INVALID,
          message: 'Applied promo code is no longer valid',
        });
      } else {
        if (offer.validUntil < now) {
          errors.push({
            type: ValidationErrorType.PROMO_EXPIRED,
            message: `Promo code "${offer.code}" has expired`,
          });
        }
        
        if (offer.usageLimit && offer.usageCount >= offer.usageLimit) {
          errors.push({
            type: ValidationErrorType.PROMO_USAGE_EXCEEDED,
            message: `Promo code "${offer.code}" usage limit exceeded`,
          });
        }
        
        if (offer.minimumOrderValue && cart.summary.subtotal < offer.minimumOrderValue.toNumber()) {
          errors.push({
            type: ValidationErrorType.PROMO_MIN_ORDER_NOT_MET,
            message: `Minimum order of ${offer.minimumOrderValue.toNumber()} EGP required for this promo code`,
          });
        }

        if (offer.usageLimit && offer.usageCount >= offer.usageLimit - 5) {
          warnings.push({
            type: ValidationWarningType.PROMO_NEAR_LIMIT,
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

  // ============================================================================
  // CALCULATE GUEST CART (public endpoint)
  // ============================================================================

  async calculateGuestCart(
    restaurantId: string,
    dto: CalculateGuestCartDto,
  ): Promise<Omit<CartResponseDto, 'id' | 'lastActivityAt' | 'createdAt' | 'updatedAt'>> {
    const items: CartItemResponseDto[] = [];

    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id: restaurantId },
    });

    if (!restaurant) {
      throw new NotFoundException('Restaurant not found');
    }

    for (const guestItem of dto.items) {
      const menuItem = await this.prisma.menuItem.findFirst({
        where: {
          id: guestItem.menuItemId,
          restaurantId,
        },
      });

      if (!menuItem) continue;

      let variant: ItemVariant | null = null;
      if (guestItem.variantId) {
        const foundVariant = await this.prisma.itemVariant.findUnique({
          where: { id: guestItem.variantId },
        });
        variant = foundVariant;
      }

      const modifiers: Modifier[] = [];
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

      const cartModifiers: CartModifierResponseDto[] = modifiers.map((m) => ({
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
    let appliedOffer: { id: string; code: string; description: string; discountAmount: number } | null = null;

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
        const isValid =
          offer.validFrom <= now &&
          offer.validUntil >= now &&
          (!offer.usageLimit || offer.usageCount < offer.usageLimit) &&
          (!offer.minimumOrderValue || subtotal >= offer.minimumOrderValue.toNumber());

        if (isValid) {
          if (offer.discountType === 'PERCENTAGE') {
            discount = subtotal * (offer.discountValue.toNumber() / 100);
            if (offer.maxDiscountAmount) {
              discount = Math.min(discount, offer.maxDiscountAmount.toNumber());
            }
          } else {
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

  // ============================================================================
  // HELPER METHODS
  // ============================================================================

  private async formatCartResponse(cart: any, restaurantId: string): Promise<CartResponseDto> {
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id: restaurantId },
    });

    if (!restaurant) {
      throw new NotFoundException('Restaurant not found');
    }

    const items = cart.items.map((item: any) => {
      const basePrice = item.menuItem.price.toNumber();
      const variantPrice = item.variant ? item.variant.priceModifier.toNumber() : 0;
      const modifiersTotal = item.modifiers.reduce(
        (sum: number, cm: any) => sum + cm.modifier.price.toNumber(),
        0,
      );
      const itemTotal = (basePrice + variantPrice + modifiersTotal) * item.quantity;

      const isAvailable =
        item.menuItem.isAvailable &&
        (!item.variant || item.variant.isAvailable) &&
        item.modifiers.every((cm: any) => cm.modifier.isAvailable);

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
        modifiers: item.modifiers.map((cm: any) => ({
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

    const subtotal = items.reduce((sum: number, item: any) => sum + item.itemTotal, 0);
    const tax = subtotal * restaurant.taxRate.toNumber();
    const deliveryFee = restaurant.deliveryFee.toNumber();
    let discount = 0;
    let appliedOffer: { id: string; code: string; description: string; discountAmount: number } | null = null;

    if (cart.offer) {
      if (cart.offer.discountType === 'PERCENTAGE') {
        discount = subtotal * (cart.offer.discountValue.toNumber() / 100);
        if (cart.offer.maxDiscountAmount) {
          discount = Math.min(discount, cart.offer.maxDiscountAmount.toNumber());
        }
      } else {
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
        itemsCount: items.reduce((sum: number, item: any) => sum + item.quantity, 0),
        subtotal,
        tax,
        deliveryFee,
        discount,
        total,
        meetsMinimumOrder: subtotal >= restaurant.minimumOrderValue.toNumber(),
        minimumOrderValue: restaurant.minimumOrderValue.toNumber(),
        hasUnavailableItems: items.some((item: any) => !item.isAvailable),
      },
      lastActivityAt: cart.lastActivityAt,
      createdAt: cart.createdAt,
      updatedAt: cart.updatedAt,
    };
  }

  private findDuplicateCartItem(
    cartItems: any[],
    menuItemId: string,
    variantId: string | null,
    modifierIds: string[],
    specialInstructions: string | null,
  ): any | null {
    return cartItems.find((item) => {
      if (item.menuItemId !== menuItemId) return false;
      if (item.variantId !== variantId) return false;
      if (item.specialInstructions !== specialInstructions) return false;

      const itemModifierIds = item.modifiers.map((m: any) => m.modifierId || m.modifier?.id).filter(Boolean).sort();
      const searchModifierIds = [...modifierIds].sort();

      if (itemModifierIds.length !== searchModifierIds.length) return false;
      return itemModifierIds.every((id: string, index: number) => id === searchModifierIds[index]);
    });
  }

  // ============================================================================
  // CLEANUP EXPIRED CARTS (background job)
  // ============================================================================

  async cleanupExpiredCarts(): Promise<number> {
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
}