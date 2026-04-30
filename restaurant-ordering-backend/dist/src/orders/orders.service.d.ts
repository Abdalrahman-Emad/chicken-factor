import { PrismaService } from '../database/prisma.service';
import { EmailService } from '../email/email.service';
import { OrdersGateway } from './orders.gateway';
import { PlaceOrderDto, UpdateOrderStatusDto, AdminOrderFiltersDto, OrderResponseDto, OrderListItemDto, PaginatedOrdersDto, DashboardStatsDto } from './dto/orders.dto';
export declare class OrdersService {
    private prisma;
    private emailService;
    private ordersGateway;
    constructor(prisma: PrismaService, emailService: EmailService, ordersGateway: OrdersGateway);
    placeOrder(userId: string, restaurantId: string, dto: PlaceOrderDto): Promise<OrderResponseDto>;
    getOrderDetails(orderId: string, restaurantId: string): Promise<OrderResponseDto>;
    getCustomerOrders(userId: string, restaurantId: string): Promise<OrderListItemDto[]>;
    cancelOrder(userId: string, orderId: string, restaurantId: string): Promise<OrderResponseDto>;
    getAdminOrders(restaurantId: string, filters: AdminOrderFiltersDto): Promise<PaginatedOrdersDto>;
    updateOrderStatus(restaurantId: string, orderId: string, adminId: string, dto: UpdateOrderStatusDto): Promise<OrderResponseDto>;
    adminCancelOrder(restaurantId: string, orderId: string, adminId: string, reason?: string): Promise<OrderResponseDto>;
    getDashboardStats(restaurantId: string): Promise<DashboardStatsDto>;
    private generateOrderNumber;
    private validateStatusTransition;
    private formatOrderResponse;
}
