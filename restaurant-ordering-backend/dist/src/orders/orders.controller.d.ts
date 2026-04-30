import { OrdersService } from './orders.service';
import { PlaceOrderDto, UpdateOrderStatusDto, AdminOrderFiltersDto, OrderResponseDto, OrderListItemDto, PaginatedOrdersDto, DashboardStatsDto } from './dto/orders.dto';
export declare class OrdersController {
    private ordersService;
    constructor(ordersService: OrdersService);
    private readonly RESTAURANT_ID;
    getDashboardStats(): Promise<DashboardStatsDto>;
    getAdminOrders(filters: AdminOrderFiltersDto): Promise<PaginatedOrdersDto>;
    getAdminOrderDetails(orderId: string): Promise<OrderResponseDto>;
    updateOrderStatus(admin: any, orderId: string, dto: UpdateOrderStatusDto): Promise<OrderResponseDto>;
    adminCancelOrder(admin: any, orderId: string, body: {
        reason?: string;
    }): Promise<OrderResponseDto>;
    placeOrder(user: any, dto: PlaceOrderDto): Promise<OrderResponseDto>;
    getCustomerOrders(user: any): Promise<OrderListItemDto[]>;
    cancelOrder(user: any, orderId: string): Promise<OrderResponseDto>;
    getOrderDetails(user: any, orderId: string): Promise<OrderResponseDto>;
}
