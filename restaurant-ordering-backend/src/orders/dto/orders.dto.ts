import { IsNotEmpty, IsEnum, IsUUID, IsOptional, IsString, IsDateString, IsInt, Min } from 'class-validator';
import { OrderType, PaymentMethod, OrderStatus } from '@prisma/client';
import { Type } from 'class-transformer'; // ← ADD THIS IMPORT

// ============================================================================
// PLACE ORDER
// ============================================================================

export class PlaceOrderDto {
  @IsEnum(OrderType)
  @IsNotEmpty({ message: 'Order type is required' })
  orderType: OrderType; // DELIVERY or PICKUP

  @IsOptional()
  @IsUUID()
  deliveryAddressId?: string; // Required if orderType = DELIVERY

  @IsOptional()
  @IsDateString()
  scheduledFor?: string; // ISO string, null = ASAP

  @IsOptional()
  @IsString()
  specialInstructions?: string;

  @IsEnum(PaymentMethod)
  @IsNotEmpty({ message: 'Payment method is required' })
  paymentMethod: PaymentMethod; // CASH or STRIPE (future)
}

// ============================================================================
// UPDATE ORDER STATUS (Admin)
// ============================================================================

export class UpdateOrderStatusDto {
  @IsEnum(OrderStatus)
  @IsNotEmpty({ message: 'Status is required' })
  status: OrderStatus;

  @IsOptional()
  @IsString()
  notes?: string;
}

// ============================================================================
// ADMIN ORDER FILTERS
// ============================================================================

export class AdminOrderFiltersDto {
  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Type(() => Number)   // ← ADD THIS
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)   // ← ADD THIS
  @IsInt()
  @Min(1)
  limit?: number;

  @IsOptional()
  @IsString()
  sortBy?: string; // e.g., 'createdAt'

  @IsOptional()
  @IsString()
  sortOrder?: 'asc' | 'desc';
}
// ============================================================================
// RESPONSE DTOs
// ============================================================================

export class OrderItemResponseDto {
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

export class OrderResponseDto {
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

export class OrderListItemDto {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  orderType: OrderType;
  total: number;
  itemsCount: number;
  createdAt: Date;
}

export class PaginatedOrdersDto {
  orders: OrderListItemDto[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}



// Add at the bottom of orders.dto.ts

export class DashboardStatsDto {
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
    date: string;      // "2026-03-16"
    orders: number;
    revenue: number;
  }[];
}