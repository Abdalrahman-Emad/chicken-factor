import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { EmailService } from '../email/email.service';
import { OrdersGateway } from './orders.gateway';
import {
  PlaceOrderDto,
  UpdateOrderStatusDto,
  AdminOrderFiltersDto,
  OrderResponseDto,
  OrderListItemDto,
  PaginatedOrdersDto,
  DashboardStatsDto,
} from './dto/orders.dto';
import { Address, OrderStatus, OrderType, Prisma } from '@prisma/client';

@Injectable()
export class OrdersService {
  constructor(
    private prisma: PrismaService,
    private emailService: EmailService,
    private ordersGateway: OrdersGateway,
  ) {}

  // ============================================================================
  // PLACE ORDER (from cart)
  // ============================================================================

  async placeOrder(
    userId: string,
    restaurantId: string,
    dto: PlaceOrderDto,
  ): Promise<OrderResponseDto> {
    // 1. Get user info
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // 2. Get cart with all items
    const cart = await this.prisma.cart.findUnique({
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

    if (!cart || cart.items.length === 0) {
      throw new BadRequestException('Cart is empty');
    }

    // 3. Validate all items are still available
    for (const item of cart.items) {
      if (!item.menuItem.isAvailable) {
        throw new BadRequestException(`"${item.menuItem.name}" is no longer available`);
      }
      if (item.variant && !item.variant.isAvailable) {
        throw new BadRequestException(`Selected variant of "${item.menuItem.name}" is unavailable`);
      }
      for (const mod of item.modifiers) {
        if (!mod.modifier.isAvailable) {
          throw new BadRequestException(`Modifier "${mod.modifier.name}" is unavailable`);
        }
      }
    }

    // 4. Get restaurant settings
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id: restaurantId },
    });

    if (!restaurant) {
      throw new NotFoundException('Restaurant not found');
    }

    // 5. Validate delivery address if delivery order
let deliveryAddress: Address | null = null;

let deliveryAddressSnapshot: {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  deliveryInstructions?: string | null;
} | null = null;

    if (dto.orderType === OrderType.DELIVERY) {
      if (!dto.deliveryAddressId) {
        throw new BadRequestException('Delivery address is required for delivery orders');
      }

      deliveryAddress = await this.prisma.address.findFirst({
        where: {
          id: dto.deliveryAddressId,
          userId,
        },
      });

      if (!deliveryAddress) {
        throw new NotFoundException('Delivery address not found');
      }

      // Create address snapshot
      deliveryAddressSnapshot = {
        street: deliveryAddress.street,
        city: deliveryAddress.city,
        state: deliveryAddress.state,
        zipCode: deliveryAddress.zipCode,
        country: deliveryAddress.country,
        deliveryInstructions: deliveryAddress.deliveryInstructions,
      };
    }

    // 6. Calculate pricing
    let subtotal = 0;
const cartItemDetails: {
  item: any;
  unitPrice: number;
  itemSubtotal: number;
}[] = [];

    for (const item of cart.items) {
      const basePrice = item.menuItem.price.toNumber();
      const variantPrice = item.variant ? item.variant.priceModifier.toNumber() : 0;
      const modifiersTotal = item.modifiers.reduce(
        (sum, m) => sum + m.modifier.price.toNumber(),
        0,
      );

      const unitPrice = basePrice + variantPrice + modifiersTotal;
      const itemSubtotal = unitPrice * item.quantity;
      subtotal += itemSubtotal;

      cartItemDetails.push({
        item,
        unitPrice,
        itemSubtotal,
      });
    }

    // Tax (14% on food only)
    const taxAmount = subtotal * restaurant.taxRate.toNumber();

    // Delivery fee (only for delivery orders)
    const deliveryFee =
      dto.orderType === OrderType.DELIVERY ? restaurant.deliveryFee.toNumber() : 0;

    // Discount from promo code
    let discount = 0;
    if (cart.offer) {
      if (cart.offer.discountType === 'PERCENTAGE') {
        discount = subtotal * (cart.offer.discountValue.toNumber() / 100);
        if (cart.offer.maxDiscountAmount) {
          discount = Math.min(discount, cart.offer.maxDiscountAmount.toNumber());
        }
      } else {
        discount = cart.offer.discountValue.toNumber();
      }
    }

    const total = subtotal + taxAmount + deliveryFee - discount;

    // 7. Check minimum order value
    if (subtotal < restaurant.minimumOrderValue.toNumber()) {
      throw new BadRequestException(
        `Minimum order value is ${restaurant.minimumOrderValue} EGP. Current order: ${subtotal.toFixed(2)} EGP`,
      );
    }

    // 8. Validate scheduled time if provided
    if (dto.scheduledFor) {
      const scheduledDate = new Date(dto.scheduledFor);
      const now = new Date();

      // Must be at least 30 minutes in future
      const thirtyMinutesFromNow = new Date(now.getTime() + 30 * 60000);
      if (scheduledDate < thirtyMinutesFromNow) {
        throw new BadRequestException('Scheduled time must be at least 30 minutes from now');
      }

      // Cannot be more than 7 days in future
      const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60000);
      if (scheduledDate > sevenDaysFromNow) {
        throw new BadRequestException('Scheduled time cannot be more than 7 days in future');
      }

      // TODO: Check against operating hours
      // For now, we'll skip this validation
    }

    // 9. Calculate estimated preparation time
    const maxPrepTime = Math.max(
      ...cart.items.map((item) => item.menuItem.preparationTime || 0),
    );
    const estimatedPreparationTime = Math.max(maxPrepTime, restaurant.preparationTime);

    // Estimated delivery time (prep time + 30 min delivery for delivery orders)
    const estimatedDeliveryTime = new Date();
    if (dto.scheduledFor) {
      estimatedDeliveryTime.setTime(new Date(dto.scheduledFor).getTime());
    }
    estimatedDeliveryTime.setMinutes(
      estimatedDeliveryTime.getMinutes() +
        estimatedPreparationTime +
        (dto.orderType === OrderType.DELIVERY ? 30 : 0),
    );

    // 10. Generate order number
    const orderNumber = await this.generateOrderNumber(restaurantId);

    // 11. Create order in transaction
    const order = await this.prisma.$transaction(async (tx) => {
      // Create order
      const newOrder = await tx.order.create({
        data: {
          restaurantId,
          userId,
          orderNumber,
          status: OrderStatus.PENDING,
          orderType: dto.orderType,
          paymentMethod: dto.paymentMethod,
          paymentStatus: 'PENDING',
          customerName: `${user.firstName} ${user.lastName}`,
          customerEmail: user.email,
          customerPhone: user.phone,
          deliveryAddressId: deliveryAddress?.id || null,
          deliveryAddressSnapshot: deliveryAddressSnapshot as any,
          subtotal,
          taxAmount,
          deliveryFee,
          discount,
          total,
          specialInstructions: dto.specialInstructions || null,
          scheduledFor: dto.scheduledFor ? new Date(dto.scheduledFor) : null,
          estimatedPreparationTime,
          estimatedDeliveryTime,
          offerId: cart.offer?.id || null,
        },
      });

      // Create order items
      for (const detail of cartItemDetails) {
        const { item, unitPrice, itemSubtotal } = detail;

        // Create menu item snapshot
        const menuItemSnapshot = {
          name: item.menuItem.name,
          description: item.menuItem.description,
          price: item.menuItem.price.toNumber(),
        };

        const variantSnapshot = item.variant
          ? {
              name: item.variant.name,
              priceModifier: item.variant.priceModifier.toNumber(),
            }
          : null;

        const orderItem = await tx.orderItem.create({
          data: {
            orderId: newOrder.id,
            menuItemId: item.menuItemId,
            menuItemSnapshot: menuItemSnapshot as any,
            variantId: item.variantId,
            variantSnapshot: variantSnapshot as any,
            quantity: item.quantity,
            unitPrice,
            subtotal: itemSubtotal,
            specialInstructions: item.specialInstructions,
          },
        });

        // Create order item modifiers
        for (const mod of item.modifiers) {
          const modifierSnapshot = {
            name: mod.modifier.name,
            price: mod.modifier.price.toNumber(),
          };

          await tx.orderItemModifier.create({
            data: {
              orderItemId: orderItem.id,
              modifierId: mod.modifierId,
              modifierSnapshot: modifierSnapshot as any,
              price: mod.modifier.price.toNumber(),
            },
          });
        }
      }

      // Create initial status history
      await tx.orderStatusHistory.create({
        data: {
          orderId: newOrder.id,
          status: OrderStatus.PENDING,
          notes: 'Order placed',
        },
      });

      // Increment promo code usage if applied
      if (cart.offer) {
        await tx.offer.update({
          where: { id: cart.offer.id },
          data: {
            usageCount: {
              increment: 1,
            },
          },
        });
      }

      // Clear cart
      await tx.cartItem.deleteMany({
        where: { cartId: cart.id },
      });

      await tx.cart.update({
        where: { id: cart.id },
        data: { offerId: null },
      });

      return newOrder;
    });

    // 12. Send confirmation email
    if (user.email) {
      try {
        await this.emailService.sendOrderConfirmationEmail(
          user.email,
          orderNumber,
          `${user.firstName} ${user.lastName}`,
          total,
        );
      } catch (error) {
        console.error('Failed to send order confirmation email:', error);
        // Don't fail the order if email fails
      }
    }

    // 13. Get order details for response
    const orderResponse = await this.getOrderDetails(order.id, restaurantId);

    // 14. Emit WebSocket notification for new order
    this.ordersGateway.notifyNewOrder(orderResponse, restaurantId);

    // 15. Update real-time stats
    this.ordersGateway.emitOrderStats(restaurantId);

    return orderResponse;
  }

  // ============================================================================
  // GET ORDER DETAILS (without emitting events)
  // ============================================================================

  async getOrderDetails(orderId: string, restaurantId: string): Promise<OrderResponseDto> {
    const order = await this.prisma.order.findFirst({
      where: {
        id: orderId,
        restaurantId,
      },
      include: {
        items: {
          include: {
            modifiers: true,
          },
        },
        user: true,
        offer: true,
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return this.formatOrderResponse(order);
  }

  // ============================================================================
  // GET CUSTOMER'S ORDERS
  // ============================================================================

  async getCustomerOrders(userId: string, restaurantId: string): Promise<OrderListItemDto[]> {
    const orders = await this.prisma.order.findMany({
      where: {
        userId,
        restaurantId,
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 50, // Last 50 orders
      include: {
        items: true,
      },
    });

    return orders.map((order) => ({
      id: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      orderType: order.orderType,
      total: order.total.toNumber(),
      itemsCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
      createdAt: order.createdAt,
    }));
  }

  // ============================================================================
  // CANCEL ORDER (Customer)
  // ============================================================================

  async cancelOrder(userId: string, orderId: string, restaurantId: string): Promise<OrderResponseDto> {
    const order = await this.prisma.order.findFirst({
      where: {
        id: orderId,
        userId,
        restaurantId,
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // Can only cancel if PENDING and within cancellation window
    if (order.status !== OrderStatus.PENDING) {
      throw new BadRequestException('Order cannot be cancelled. Please contact the restaurant.');
    }

    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id: restaurantId },
    });

    const now = new Date();
    const orderTime = new Date(order.createdAt);
    const minutesSinceOrder = (now.getTime() - orderTime.getTime()) / 60000;

    if (!restaurant) {
  throw new NotFoundException('Restaurant not found');
}


    if (minutesSinceOrder > restaurant.customerCancellationWindowMinutes) {
      throw new BadRequestException(
        `Order can only be cancelled within ${restaurant.customerCancellationWindowMinutes} minutes of placing. Please contact the restaurant.`,
      );
    }

    // Cancel order
    await this.prisma.$transaction([
      this.prisma.order.update({
        where: { id: orderId },
        data: { status: OrderStatus.CANCELLED },
      }),
      this.prisma.orderStatusHistory.create({
        data: {
          orderId,
          status: OrderStatus.CANCELLED,
          notes: 'Cancelled by customer',
        },
      }),
    ]);

    const orderResponse = await this.getOrderDetails(orderId, restaurantId);

    // Emit WebSocket notification for cancellation
    this.ordersGateway.notifyOrderCancellation(orderResponse, restaurantId);

    // Update real-time stats
    this.ordersGateway.emitOrderStats(restaurantId);

    return orderResponse;
  }

  // ============================================================================
  // ADMIN: GET ALL ORDERS (with filters)
  // ============================================================================

  async getAdminOrders(
    restaurantId: string,
    filters: AdminOrderFiltersDto,
  ): Promise<PaginatedOrdersDto> {
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const skip = (page - 1) * limit;

    // Build where clause
    const where: Prisma.OrderWhereInput = {
      restaurantId,
    };

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.startDate && filters.endDate) {
      where.createdAt = {
        gte: new Date(filters.startDate),
        lte: new Date(filters.endDate),
      };
    } else if (filters.startDate) {
      where.createdAt = {
        gte: new Date(filters.startDate),
      };
    } else if (filters.endDate) {
      where.createdAt = {
        lte: new Date(filters.endDate),
      };
    }

    if (filters.search) {
      where.OR = [
        { customerName: { contains: filters.search, mode: 'insensitive' } },
        { customerPhone: { contains: filters.search } },
      ];
    }

    // Get total count
    const total = await this.prisma.order.count({ where });

    // Get orders
    const orders = await this.prisma.order.findMany({
      where,
      orderBy: {
        createdAt: 'desc',
      },
      skip,
      take: limit,
      include: {
        items: true,
      },
    });

    return {
      orders: orders.map((order) => ({
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        orderType: order.orderType,
        total: order.total.toNumber(),
        itemsCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
        createdAt: order.createdAt,
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  // ============================================================================
  // ADMIN: UPDATE ORDER STATUS
  // ============================================================================

  async updateOrderStatus(
    restaurantId: string,
    orderId: string,
    adminId: string,
    dto: UpdateOrderStatusDto,
  ): Promise<OrderResponseDto> {
    const order = await this.prisma.order.findFirst({
      where: {
        id: orderId,
        restaurantId,
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    // Cannot change status if already DELIVERED or CANCELLED
    if (order.status === OrderStatus.DELIVERED || order.status === OrderStatus.CANCELLED) {
      throw new BadRequestException('Cannot change status of completed or cancelled orders');
    }

    // Validate status transition
    this.validateStatusTransition(order.status, dto.status);

    // Update order status
    await this.prisma.$transaction([
      this.prisma.order.update({
        where: { id: orderId },
        data: {
          status: dto.status,
          actualDeliveryTime:
            dto.status === OrderStatus.DELIVERED ? new Date() : order.actualDeliveryTime,
        },
      }),
      this.prisma.orderStatusHistory.create({
        data: {
          orderId,
          status: dto.status,
          changedById: adminId,
          notes: dto.notes || null,
        },
      }),
    ]);

    const orderResponse = await this.getOrderDetails(orderId, restaurantId);

    // Emit WebSocket notification for status update
    this.ordersGateway.notifyOrderUpdate(orderResponse, restaurantId);

    // Update real-time stats
    this.ordersGateway.emitOrderStats(restaurantId);

    return orderResponse;
  }

  // ============================================================================
  // ADMIN: CANCEL ORDER
  // ============================================================================

  async adminCancelOrder(
    restaurantId: string,
    orderId: string,
    adminId: string,
    reason?: string,
  ): Promise<OrderResponseDto> {
    const order = await this.prisma.order.findFirst({
      where: {
        id: orderId,
        restaurantId,
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.status === OrderStatus.DELIVERED) {
      throw new BadRequestException('Cannot cancel delivered orders');
    }

    if (order.status === OrderStatus.CANCELLED) {
      throw new BadRequestException('Order is already cancelled');
    }

    // Cancel order
    await this.prisma.$transaction([
      this.prisma.order.update({
        where: { id: orderId },
        data: { status: OrderStatus.CANCELLED },
      }),
      this.prisma.orderStatusHistory.create({
        data: {
          orderId,
          status: OrderStatus.CANCELLED,
          changedById: adminId,
          notes: reason || 'Cancelled by admin',
        },
      }),
    ]);

    const orderResponse = await this.getOrderDetails(orderId, restaurantId);

    // Emit WebSocket notification for admin cancellation
    this.ordersGateway.notifyOrderCancellation(orderResponse, restaurantId);

    // Update real-time stats
    this.ordersGateway.emitOrderStats(restaurantId);

    return orderResponse;
  }



  // ============================================================================
// ADMIN: DASHBOARD STATS
// ============================================================================

async getDashboardStats(restaurantId: string): Promise<DashboardStatsDto> {
  const now = new Date();

  // ── Time boundaries ────────────────────────────────────────────────────────
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);

  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);

  // Start of current week (Monday)
  const startOfWeek = new Date(now);
  const dayOfWeek = startOfWeek.getDay(); // 0 = Sunday
  const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  startOfWeek.setDate(startOfWeek.getDate() - daysToMonday);
  startOfWeek.setHours(0, 0, 0, 0);

  // Start of current month
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  // Last 30 days for the chart
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);
  thirtyDaysAgo.setHours(0, 0, 0, 0);

  // ── Run all queries in parallel ────────────────────────────────────────────
  const [
    statusCounts,
    totalOrders,
    todayRevenue,
    weekRevenue,
    monthRevenue,
    allTimeRevenue,
    recentOrders,
    topItemsRaw,
    ordersLast30Days,
  ] = await Promise.all([

    // 1. Count by status (all time)
    this.prisma.order.groupBy({
      by: ['status'],
      where: { restaurantId },
      _count: { id: true },
    }),

    // 2. Total order count
    this.prisma.order.count({
      where: { restaurantId },
    }),

    // 3. Today's revenue (delivered + out_for_delivery only = real revenue)
    this.prisma.order.aggregate({
      where: {
        restaurantId,
        createdAt: { gte: startOfToday, lte: endOfToday },
        status: { notIn: [OrderStatus.CANCELLED] },
      },
      _sum: { total: true },
      _count: { id: true },
    }),

    // 4. This week revenue
    this.prisma.order.aggregate({
      where: {
        restaurantId,
        createdAt: { gte: startOfWeek },
        status: { notIn: [OrderStatus.CANCELLED] },
      },
      _sum: { total: true },
    }),

    // 5. This month revenue
    this.prisma.order.aggregate({
      where: {
        restaurantId,
        createdAt: { gte: startOfMonth },
        status: { notIn: [OrderStatus.CANCELLED] },
      },
      _sum: { total: true },
    }),

    // 6. All-time revenue + avg order value
    this.prisma.order.aggregate({
      where: {
        restaurantId,
        status: { notIn: [OrderStatus.CANCELLED] },
      },
      _sum: { total: true },
      _avg: { total: true },
    }),

    // 7. Recent 8 orders
    this.prisma.order.findMany({
      where: { restaurantId },
      orderBy: { createdAt: 'desc' },
      take: 8,
      include: {
        items: { select: { quantity: true } },
      },
    }),

    // 8. Top menu items by order frequency (last 30 days)
    this.prisma.orderItem.groupBy({
      by: ['menuItemId'],
      where: {
        order: {
          restaurantId,
          createdAt: { gte: thirtyDaysAgo },
          status: { notIn: [OrderStatus.CANCELLED] },
        },
      },
      _count: { id: true },
      _sum: { quantity: true },
      orderBy: { _count: { id: 'desc' } },
      take: 5,
    }),

    // 9. Orders per day for last 30 days (for chart)
    this.prisma.order.findMany({
      where: {
        restaurantId,
        createdAt: { gte: thirtyDaysAgo },
        status: { notIn: [OrderStatus.CANCELLED] },
      },
      select: {
        createdAt: true,
        total: true,
      },
      orderBy: { createdAt: 'asc' },
    }),
  ]);

  // ── Resolve top item names from menuItemSnapshot ───────────────────────────
  // Fetch one sample orderItem per menuItemId to read the name snapshot
  const topItemsWithNames = await Promise.all(
    topItemsRaw.map(async (row) => {
      const sample = await this.prisma.orderItem.findFirst({
        where: { menuItemId: row.menuItemId },
        select: { menuItemSnapshot: true },
      });
      const snapshot = sample?.menuItemSnapshot as any;
      return {
        menuItemId: row.menuItemId,
        name: snapshot?.name ?? 'Unknown Item',
        totalOrders: row._count.id,
        totalQuantity: row._sum.quantity ?? 0,
      };
    }),
  );

  // ── Build status counts map ────────────────────────────────────────────────
  const countByStatus = statusCounts.reduce(
    (acc, row) => {
      acc[row.status] = row._count.id;
      return acc;
    },
    {} as Record<string, number>,
  );

  // ── Aggregate orders-over-time by date ────────────────────────────────────
  const dailyMap = new Map<string, { orders: number; revenue: number }>();

  // Pre-fill all 30 days with 0 so the chart has no gaps
  for (let i = 0; i < 30; i++) {
    const d = new Date(thirtyDaysAgo);
    d.setDate(d.getDate() + i);
    const key = d.toISOString().split('T')[0];
    dailyMap.set(key, { orders: 0, revenue: 0 });
  }

  for (const order of ordersLast30Days) {
    const key = order.createdAt.toISOString().split('T')[0];
    const existing = dailyMap.get(key) ?? { orders: 0, revenue: 0 };
    dailyMap.set(key, {
      orders: existing.orders + 1,
      revenue: existing.revenue + order.total.toNumber(),
    });
  }

  const ordersOverTime = Array.from(dailyMap.entries()).map(([date, val]) => ({
    date,
    orders: val.orders,
    revenue: Math.round(val.revenue * 100) / 100,
  }));

  // ── Format recent orders ───────────────────────────────────────────────────
  const formattedRecentOrders = recentOrders.map((order) => ({
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    orderType: order.orderType,
    total: order.total.toNumber(),
    customerName: order.customerName,
    itemsCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
    createdAt: order.createdAt,
  }));

  // ── Assemble response ──────────────────────────────────────────────────────
  return {
    stats: {
      todayOrders:      todayRevenue._count.id,
      pendingOrders:    countByStatus[OrderStatus.PENDING]          ?? 0,
      confirmedOrders:  countByStatus[OrderStatus.CONFIRMED]        ?? 0,
      preparingOrders:  countByStatus[OrderStatus.PREPARING]        ?? 0,
      deliveredOrders:  countByStatus[OrderStatus.DELIVERED]        ?? 0,
      cancelledOrders:  countByStatus[OrderStatus.CANCELLED]        ?? 0,
      totalOrders,
    },
    revenue: {
      today:             Math.round((todayRevenue._sum.total?.toNumber()  ?? 0) * 100) / 100,
      thisWeek:          Math.round((weekRevenue._sum.total?.toNumber()   ?? 0) * 100) / 100,
      thisMonth:         Math.round((monthRevenue._sum.total?.toNumber()  ?? 0) * 100) / 100,
      allTime:           Math.round((allTimeRevenue._sum.total?.toNumber() ?? 0) * 100) / 100,
      averageOrderValue: Math.round((allTimeRevenue._avg.total?.toNumber() ?? 0) * 100) / 100,
    },
    recentOrders: formattedRecentOrders,
    topItems: topItemsWithNames,
    ordersOverTime,
  };
}

  // ============================================================================
  // HELPER METHODS
  // ============================================================================

  private async generateOrderNumber(restaurantId: string): Promise<string> {
    const today = new Date();
    const dateStr = today.toISOString().split('T')[0].replace(/-/g, ''); // YYYYMMDD

    const startOfDay = new Date(today.setHours(0, 0, 0, 0));
    const endOfDay = new Date(today.setHours(23, 59, 59, 999));

    const count = await this.prisma.order.count({
      where: {
        restaurantId,
        createdAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
    });

    const sequence = (count + 1).toString().padStart(4, '0');
    return `ORD-${dateStr}-${sequence}`;
  }

  private validateStatusTransition(currentStatus: OrderStatus, newStatus: OrderStatus): void {
    const validTransitions: Record<OrderStatus, OrderStatus[]> = {
      PENDING: [OrderStatus.CONFIRMED, OrderStatus.CANCELLED],
      CONFIRMED: [OrderStatus.PREPARING, OrderStatus.CANCELLED],
      PREPARING: [OrderStatus.READY, OrderStatus.CANCELLED],
      READY: [OrderStatus.OUT_FOR_DELIVERY, OrderStatus.DELIVERED],
      OUT_FOR_DELIVERY: [OrderStatus.DELIVERED],
      DELIVERED: [],
      CANCELLED: [],
    };

    if (!validTransitions[currentStatus].includes(newStatus)) {
      throw new BadRequestException(
        `Cannot transition from ${currentStatus} to ${newStatus}`,
      );
    }
  }

  private formatOrderResponse(order: any): OrderResponseDto {
    const items = order.items.map((item) => {
      const snapshot = item.menuItemSnapshot as any;
      const variantSnapshot = item.variantSnapshot as any;

      return {
        id: item.id,
        menuItem: {
          name: snapshot.name,
          price: snapshot.price,
        },
        variant: variantSnapshot
          ? {
              name: variantSnapshot.name,
              priceModifier: variantSnapshot.priceModifier,
            }
          : null,
        modifiers: item.modifiers.map((mod) => {
          const modSnapshot = mod.modifierSnapshot as any;
          return {
            name: modSnapshot.name,
            price: modSnapshot.price,
          };
        }),
        quantity: item.quantity,
        unitPrice: item.unitPrice.toNumber(),
        subtotal: item.subtotal.toNumber(),
        specialInstructions: item.specialInstructions,
      };
    });

    const deliveryAddressSnapshot = order.deliveryAddressSnapshot as any;

    return {
      id: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      orderType: order.orderType,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      customer: {
        id: order.userId,
        name: order.customerName,
        email: order.customerEmail,
        phone: order.customerPhone,
      },
      items,
      pricing: {
        subtotal: order.subtotal.toNumber(),
        taxAmount: order.taxAmount.toNumber(),
        deliveryFee: order.deliveryFee.toNumber(),
        discount: order.discount.toNumber(),
        total: order.total.toNumber(),
      },
      deliveryAddress: deliveryAddressSnapshot
        ? {
            street: deliveryAddressSnapshot.street,
            city: deliveryAddressSnapshot.city,
            state: deliveryAddressSnapshot.state,
            zipCode: deliveryAddressSnapshot.zipCode,
            deliveryInstructions: deliveryAddressSnapshot.deliveryInstructions || null,
          }
        : null,
      timing: {
        scheduledFor: order.scheduledFor,
        estimatedPreparationTime: order.estimatedPreparationTime,
        estimatedDeliveryTime: order.estimatedDeliveryTime,
        actualDeliveryTime: order.actualDeliveryTime,
      },
      specialInstructions: order.specialInstructions,
      appliedOffer: order.offer
        ? {
            code: order.offer.code,
            description: order.offer.description,
            discountAmount: order.discount.toNumber(),
          }
        : null,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    };
  }
}



