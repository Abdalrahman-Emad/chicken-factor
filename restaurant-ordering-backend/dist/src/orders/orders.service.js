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
exports.OrdersService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../database/prisma.service");
const email_service_1 = require("../email/email.service");
const orders_gateway_1 = require("./orders.gateway");
const client_1 = require("@prisma/client");
let OrdersService = class OrdersService {
    prisma;
    emailService;
    ordersGateway;
    constructor(prisma, emailService, ordersGateway) {
        this.prisma = prisma;
        this.emailService = emailService;
        this.ordersGateway = ordersGateway;
    }
    async placeOrder(userId, restaurantId, dto) {
        const user = await this.prisma.user.findUnique({
            where: { id: userId },
        });
        if (!user) {
            throw new common_1.NotFoundException('User not found');
        }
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
            throw new common_1.BadRequestException('Cart is empty');
        }
        for (const item of cart.items) {
            if (!item.menuItem.isAvailable) {
                throw new common_1.BadRequestException(`"${item.menuItem.name}" is no longer available`);
            }
            if (item.variant && !item.variant.isAvailable) {
                throw new common_1.BadRequestException(`Selected variant of "${item.menuItem.name}" is unavailable`);
            }
            for (const mod of item.modifiers) {
                if (!mod.modifier.isAvailable) {
                    throw new common_1.BadRequestException(`Modifier "${mod.modifier.name}" is unavailable`);
                }
            }
        }
        const restaurant = await this.prisma.restaurant.findUnique({
            where: { id: restaurantId },
        });
        if (!restaurant) {
            throw new common_1.NotFoundException('Restaurant not found');
        }
        let deliveryAddress = null;
        let deliveryAddressSnapshot = null;
        if (dto.orderType === client_1.OrderType.DELIVERY) {
            if (!dto.deliveryAddressId) {
                throw new common_1.BadRequestException('Delivery address is required for delivery orders');
            }
            deliveryAddress = await this.prisma.address.findFirst({
                where: {
                    id: dto.deliveryAddressId,
                    userId,
                },
            });
            if (!deliveryAddress) {
                throw new common_1.NotFoundException('Delivery address not found');
            }
            deliveryAddressSnapshot = {
                street: deliveryAddress.street,
                city: deliveryAddress.city,
                state: deliveryAddress.state,
                zipCode: deliveryAddress.zipCode,
                country: deliveryAddress.country,
                deliveryInstructions: deliveryAddress.deliveryInstructions,
            };
        }
        let subtotal = 0;
        const cartItemDetails = [];
        for (const item of cart.items) {
            const basePrice = item.menuItem.price.toNumber();
            const variantPrice = item.variant ? item.variant.priceModifier.toNumber() : 0;
            const modifiersTotal = item.modifiers.reduce((sum, m) => sum + m.modifier.price.toNumber(), 0);
            const unitPrice = basePrice + variantPrice + modifiersTotal;
            const itemSubtotal = unitPrice * item.quantity;
            subtotal += itemSubtotal;
            cartItemDetails.push({
                item,
                unitPrice,
                itemSubtotal,
            });
        }
        const taxAmount = subtotal * restaurant.taxRate.toNumber();
        const deliveryFee = dto.orderType === client_1.OrderType.DELIVERY ? restaurant.deliveryFee.toNumber() : 0;
        let discount = 0;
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
        }
        const total = subtotal + taxAmount + deliveryFee - discount;
        if (subtotal < restaurant.minimumOrderValue.toNumber()) {
            throw new common_1.BadRequestException(`Minimum order value is ${restaurant.minimumOrderValue} EGP. Current order: ${subtotal.toFixed(2)} EGP`);
        }
        if (dto.scheduledFor) {
            const scheduledDate = new Date(dto.scheduledFor);
            const now = new Date();
            const thirtyMinutesFromNow = new Date(now.getTime() + 30 * 60000);
            if (scheduledDate < thirtyMinutesFromNow) {
                throw new common_1.BadRequestException('Scheduled time must be at least 30 minutes from now');
            }
            const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60000);
            if (scheduledDate > sevenDaysFromNow) {
                throw new common_1.BadRequestException('Scheduled time cannot be more than 7 days in future');
            }
        }
        const maxPrepTime = Math.max(...cart.items.map((item) => item.menuItem.preparationTime || 0));
        const estimatedPreparationTime = Math.max(maxPrepTime, restaurant.preparationTime);
        const estimatedDeliveryTime = new Date();
        if (dto.scheduledFor) {
            estimatedDeliveryTime.setTime(new Date(dto.scheduledFor).getTime());
        }
        estimatedDeliveryTime.setMinutes(estimatedDeliveryTime.getMinutes() +
            estimatedPreparationTime +
            (dto.orderType === client_1.OrderType.DELIVERY ? 30 : 0));
        const orderNumber = await this.generateOrderNumber(restaurantId);
        const order = await this.prisma.$transaction(async (tx) => {
            const newOrder = await tx.order.create({
                data: {
                    restaurantId,
                    userId,
                    orderNumber,
                    status: client_1.OrderStatus.PENDING,
                    orderType: dto.orderType,
                    paymentMethod: dto.paymentMethod,
                    paymentStatus: 'PENDING',
                    customerName: `${user.firstName} ${user.lastName}`,
                    customerEmail: user.email,
                    customerPhone: user.phone,
                    deliveryAddressId: deliveryAddress?.id || null,
                    deliveryAddressSnapshot: deliveryAddressSnapshot,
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
            for (const detail of cartItemDetails) {
                const { item, unitPrice, itemSubtotal } = detail;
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
                        menuItemSnapshot: menuItemSnapshot,
                        variantId: item.variantId,
                        variantSnapshot: variantSnapshot,
                        quantity: item.quantity,
                        unitPrice,
                        subtotal: itemSubtotal,
                        specialInstructions: item.specialInstructions,
                    },
                });
                for (const mod of item.modifiers) {
                    const modifierSnapshot = {
                        name: mod.modifier.name,
                        price: mod.modifier.price.toNumber(),
                    };
                    await tx.orderItemModifier.create({
                        data: {
                            orderItemId: orderItem.id,
                            modifierId: mod.modifierId,
                            modifierSnapshot: modifierSnapshot,
                            price: mod.modifier.price.toNumber(),
                        },
                    });
                }
            }
            await tx.orderStatusHistory.create({
                data: {
                    orderId: newOrder.id,
                    status: client_1.OrderStatus.PENDING,
                    notes: 'Order placed',
                },
            });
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
            await tx.cartItem.deleteMany({
                where: { cartId: cart.id },
            });
            await tx.cart.update({
                where: { id: cart.id },
                data: { offerId: null },
            });
            return newOrder;
        });
        if (user.email) {
            try {
                await this.emailService.sendOrderConfirmationEmail(user.email, orderNumber, `${user.firstName} ${user.lastName}`, total);
            }
            catch (error) {
                console.error('Failed to send order confirmation email:', error);
            }
        }
        const orderResponse = await this.getOrderDetails(order.id, restaurantId);
        this.ordersGateway.notifyNewOrder(orderResponse, restaurantId);
        this.ordersGateway.emitOrderStats(restaurantId);
        return orderResponse;
    }
    async getOrderDetails(orderId, restaurantId) {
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
            throw new common_1.NotFoundException('Order not found');
        }
        return this.formatOrderResponse(order);
    }
    async getCustomerOrders(userId, restaurantId) {
        const orders = await this.prisma.order.findMany({
            where: {
                userId,
                restaurantId,
            },
            orderBy: {
                createdAt: 'desc',
            },
            take: 50,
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
    async cancelOrder(userId, orderId, restaurantId) {
        const order = await this.prisma.order.findFirst({
            where: {
                id: orderId,
                userId,
                restaurantId,
            },
        });
        if (!order) {
            throw new common_1.NotFoundException('Order not found');
        }
        if (order.status !== client_1.OrderStatus.PENDING) {
            throw new common_1.BadRequestException('Order cannot be cancelled. Please contact the restaurant.');
        }
        const restaurant = await this.prisma.restaurant.findUnique({
            where: { id: restaurantId },
        });
        const now = new Date();
        const orderTime = new Date(order.createdAt);
        const minutesSinceOrder = (now.getTime() - orderTime.getTime()) / 60000;
        if (!restaurant) {
            throw new common_1.NotFoundException('Restaurant not found');
        }
        if (minutesSinceOrder > restaurant.customerCancellationWindowMinutes) {
            throw new common_1.BadRequestException(`Order can only be cancelled within ${restaurant.customerCancellationWindowMinutes} minutes of placing. Please contact the restaurant.`);
        }
        await this.prisma.$transaction([
            this.prisma.order.update({
                where: { id: orderId },
                data: { status: client_1.OrderStatus.CANCELLED },
            }),
            this.prisma.orderStatusHistory.create({
                data: {
                    orderId,
                    status: client_1.OrderStatus.CANCELLED,
                    notes: 'Cancelled by customer',
                },
            }),
        ]);
        const orderResponse = await this.getOrderDetails(orderId, restaurantId);
        this.ordersGateway.notifyOrderCancellation(orderResponse, restaurantId);
        this.ordersGateway.emitOrderStats(restaurantId);
        return orderResponse;
    }
    async getAdminOrders(restaurantId, filters) {
        const page = filters.page || 1;
        const limit = filters.limit || 20;
        const skip = (page - 1) * limit;
        const where = {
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
        }
        else if (filters.startDate) {
            where.createdAt = {
                gte: new Date(filters.startDate),
            };
        }
        else if (filters.endDate) {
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
        const total = await this.prisma.order.count({ where });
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
    async updateOrderStatus(restaurantId, orderId, adminId, dto) {
        const order = await this.prisma.order.findFirst({
            where: {
                id: orderId,
                restaurantId,
            },
        });
        if (!order) {
            throw new common_1.NotFoundException('Order not found');
        }
        if (order.status === client_1.OrderStatus.DELIVERED || order.status === client_1.OrderStatus.CANCELLED) {
            throw new common_1.BadRequestException('Cannot change status of completed or cancelled orders');
        }
        this.validateStatusTransition(order.status, dto.status);
        await this.prisma.$transaction([
            this.prisma.order.update({
                where: { id: orderId },
                data: {
                    status: dto.status,
                    actualDeliveryTime: dto.status === client_1.OrderStatus.DELIVERED ? new Date() : order.actualDeliveryTime,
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
        this.ordersGateway.notifyOrderUpdate(orderResponse, restaurantId);
        this.ordersGateway.emitOrderStats(restaurantId);
        return orderResponse;
    }
    async adminCancelOrder(restaurantId, orderId, adminId, reason) {
        const order = await this.prisma.order.findFirst({
            where: {
                id: orderId,
                restaurantId,
            },
        });
        if (!order) {
            throw new common_1.NotFoundException('Order not found');
        }
        if (order.status === client_1.OrderStatus.DELIVERED) {
            throw new common_1.BadRequestException('Cannot cancel delivered orders');
        }
        if (order.status === client_1.OrderStatus.CANCELLED) {
            throw new common_1.BadRequestException('Order is already cancelled');
        }
        await this.prisma.$transaction([
            this.prisma.order.update({
                where: { id: orderId },
                data: { status: client_1.OrderStatus.CANCELLED },
            }),
            this.prisma.orderStatusHistory.create({
                data: {
                    orderId,
                    status: client_1.OrderStatus.CANCELLED,
                    changedById: adminId,
                    notes: reason || 'Cancelled by admin',
                },
            }),
        ]);
        const orderResponse = await this.getOrderDetails(orderId, restaurantId);
        this.ordersGateway.notifyOrderCancellation(orderResponse, restaurantId);
        this.ordersGateway.emitOrderStats(restaurantId);
        return orderResponse;
    }
    async getDashboardStats(restaurantId) {
        const now = new Date();
        const startOfToday = new Date(now);
        startOfToday.setHours(0, 0, 0, 0);
        const endOfToday = new Date(now);
        endOfToday.setHours(23, 59, 59, 999);
        const startOfWeek = new Date(now);
        const dayOfWeek = startOfWeek.getDay();
        const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
        startOfWeek.setDate(startOfWeek.getDate() - daysToMonday);
        startOfWeek.setHours(0, 0, 0, 0);
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const thirtyDaysAgo = new Date(now);
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);
        thirtyDaysAgo.setHours(0, 0, 0, 0);
        const [statusCounts, totalOrders, todayRevenue, weekRevenue, monthRevenue, allTimeRevenue, recentOrders, topItemsRaw, ordersLast30Days,] = await Promise.all([
            this.prisma.order.groupBy({
                by: ['status'],
                where: { restaurantId },
                _count: { id: true },
            }),
            this.prisma.order.count({
                where: { restaurantId },
            }),
            this.prisma.order.aggregate({
                where: {
                    restaurantId,
                    createdAt: { gte: startOfToday, lte: endOfToday },
                    status: { notIn: [client_1.OrderStatus.CANCELLED] },
                },
                _sum: { total: true },
                _count: { id: true },
            }),
            this.prisma.order.aggregate({
                where: {
                    restaurantId,
                    createdAt: { gte: startOfWeek },
                    status: { notIn: [client_1.OrderStatus.CANCELLED] },
                },
                _sum: { total: true },
            }),
            this.prisma.order.aggregate({
                where: {
                    restaurantId,
                    createdAt: { gte: startOfMonth },
                    status: { notIn: [client_1.OrderStatus.CANCELLED] },
                },
                _sum: { total: true },
            }),
            this.prisma.order.aggregate({
                where: {
                    restaurantId,
                    status: { notIn: [client_1.OrderStatus.CANCELLED] },
                },
                _sum: { total: true },
                _avg: { total: true },
            }),
            this.prisma.order.findMany({
                where: { restaurantId },
                orderBy: { createdAt: 'desc' },
                take: 8,
                include: {
                    items: { select: { quantity: true } },
                },
            }),
            this.prisma.orderItem.groupBy({
                by: ['menuItemId'],
                where: {
                    order: {
                        restaurantId,
                        createdAt: { gte: thirtyDaysAgo },
                        status: { notIn: [client_1.OrderStatus.CANCELLED] },
                    },
                },
                _count: { id: true },
                _sum: { quantity: true },
                orderBy: { _count: { id: 'desc' } },
                take: 5,
            }),
            this.prisma.order.findMany({
                where: {
                    restaurantId,
                    createdAt: { gte: thirtyDaysAgo },
                    status: { notIn: [client_1.OrderStatus.CANCELLED] },
                },
                select: {
                    createdAt: true,
                    total: true,
                },
                orderBy: { createdAt: 'asc' },
            }),
        ]);
        const topItemsWithNames = await Promise.all(topItemsRaw.map(async (row) => {
            const sample = await this.prisma.orderItem.findFirst({
                where: { menuItemId: row.menuItemId },
                select: { menuItemSnapshot: true },
            });
            const snapshot = sample?.menuItemSnapshot;
            return {
                menuItemId: row.menuItemId,
                name: snapshot?.name ?? 'Unknown Item',
                totalOrders: row._count.id,
                totalQuantity: row._sum.quantity ?? 0,
            };
        }));
        const countByStatus = statusCounts.reduce((acc, row) => {
            acc[row.status] = row._count.id;
            return acc;
        }, {});
        const dailyMap = new Map();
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
        return {
            stats: {
                todayOrders: todayRevenue._count.id,
                pendingOrders: countByStatus[client_1.OrderStatus.PENDING] ?? 0,
                confirmedOrders: countByStatus[client_1.OrderStatus.CONFIRMED] ?? 0,
                preparingOrders: countByStatus[client_1.OrderStatus.PREPARING] ?? 0,
                deliveredOrders: countByStatus[client_1.OrderStatus.DELIVERED] ?? 0,
                cancelledOrders: countByStatus[client_1.OrderStatus.CANCELLED] ?? 0,
                totalOrders,
            },
            revenue: {
                today: Math.round((todayRevenue._sum.total?.toNumber() ?? 0) * 100) / 100,
                thisWeek: Math.round((weekRevenue._sum.total?.toNumber() ?? 0) * 100) / 100,
                thisMonth: Math.round((monthRevenue._sum.total?.toNumber() ?? 0) * 100) / 100,
                allTime: Math.round((allTimeRevenue._sum.total?.toNumber() ?? 0) * 100) / 100,
                averageOrderValue: Math.round((allTimeRevenue._avg.total?.toNumber() ?? 0) * 100) / 100,
            },
            recentOrders: formattedRecentOrders,
            topItems: topItemsWithNames,
            ordersOverTime,
        };
    }
    async generateOrderNumber(restaurantId) {
        const today = new Date();
        const dateStr = today.toISOString().split('T')[0].replace(/-/g, '');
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
    validateStatusTransition(currentStatus, newStatus) {
        const validTransitions = {
            PENDING: [client_1.OrderStatus.CONFIRMED, client_1.OrderStatus.CANCELLED],
            CONFIRMED: [client_1.OrderStatus.PREPARING, client_1.OrderStatus.CANCELLED],
            PREPARING: [client_1.OrderStatus.READY, client_1.OrderStatus.CANCELLED],
            READY: [client_1.OrderStatus.OUT_FOR_DELIVERY, client_1.OrderStatus.DELIVERED],
            OUT_FOR_DELIVERY: [client_1.OrderStatus.DELIVERED],
            DELIVERED: [],
            CANCELLED: [],
        };
        if (!validTransitions[currentStatus].includes(newStatus)) {
            throw new common_1.BadRequestException(`Cannot transition from ${currentStatus} to ${newStatus}`);
        }
    }
    formatOrderResponse(order) {
        const items = order.items.map((item) => {
            const snapshot = item.menuItemSnapshot;
            const variantSnapshot = item.variantSnapshot;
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
                    const modSnapshot = mod.modifierSnapshot;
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
        const deliveryAddressSnapshot = order.deliveryAddressSnapshot;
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
};
exports.OrdersService = OrdersService;
exports.OrdersService = OrdersService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        email_service_1.EmailService,
        orders_gateway_1.OrdersGateway])
], OrdersService);
//# sourceMappingURL=orders.service.js.map