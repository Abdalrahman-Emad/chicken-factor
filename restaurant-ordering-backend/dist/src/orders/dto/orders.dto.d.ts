import { OrderType, PaymentMethod, OrderStatus } from '@prisma/client';
export declare class PlaceOrderDto {
    orderType: OrderType;
    deliveryAddressId?: string;
    scheduledFor?: string;
    specialInstructions?: string;
    paymentMethod: PaymentMethod;
}
export declare class UpdateOrderStatusDto {
    status: OrderStatus;
    notes?: string;
}
export declare class AdminOrderFiltersDto {
    status?: OrderStatus;
    startDate?: string;
    endDate?: string;
    search?: string;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
}
export declare class OrderItemResponseDto {
    id: string;
    menuItem: {
        name: string;
        price: number;
    };
    variant: {
        name: string;
        priceModifier: number;
    } | null;
    modifiers: {
        name: string;
        price: number;
    }[];
    quantity: number;
    unitPrice: number;
    subtotal: number;
    specialInstructions: string | null;
}
export declare class OrderResponseDto {
    id: string;
    orderNumber: string;
    status: OrderStatus;
    orderType: OrderType;
    paymentMethod: PaymentMethod;
    paymentStatus: string;
    customer: {
        id?: string;
        name: string;
        email: string | null;
        phone: string;
    };
    items: OrderItemResponseDto[];
    pricing: {
        subtotal: number;
        taxAmount: number;
        deliveryFee: number;
        discount: number;
        total: number;
    };
    deliveryAddress: {
        street: string;
        city: string;
        state: string;
        zipCode: string;
        deliveryInstructions: string | null;
    } | null;
    timing: {
        scheduledFor: Date | null;
        estimatedPreparationTime: number | null;
        estimatedDeliveryTime: Date | null;
        actualDeliveryTime: Date | null;
    };
    specialInstructions: string | null;
    appliedOffer: {
        code: string;
        description: string;
        discountAmount: number;
    } | null;
    createdAt: Date;
    updatedAt: Date;
}
export declare class OrderListItemDto {
    id: string;
    orderNumber: string;
    status: OrderStatus;
    orderType: OrderType;
    total: number;
    itemsCount: number;
    createdAt: Date;
}
export declare class PaginatedOrdersDto {
    orders: OrderListItemDto[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}
export declare class DashboardStatsDto {
    stats: {
        todayOrders: number;
        pendingOrders: number;
        confirmedOrders: number;
        preparingOrders: number;
        deliveredOrders: number;
        cancelledOrders: number;
        totalOrders: number;
    };
    revenue: {
        today: number;
        thisWeek: number;
        thisMonth: number;
        allTime: number;
        averageOrderValue: number;
    };
    recentOrders: {
        id: string;
        orderNumber: string;
        status: OrderStatus;
        orderType: OrderType;
        total: number;
        customerName: string;
        itemsCount: number;
        createdAt: Date;
    }[];
    topItems: {
        menuItemId: string;
        name: string;
        totalOrders: number;
        totalQuantity: number;
    }[];
    ordersOverTime: {
        date: string;
        orders: number;
        revenue: number;
    }[];
}
