import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { OrdersService } from './orders.service';
import { JwtAuthGuard, CustomerGuard, AdminGuard } from '../auth/guards/auth.guards';
import { CurrentUser } from '../auth/decorators/auth.decorators';
import {
  PlaceOrderDto,
  UpdateOrderStatusDto,
  AdminOrderFiltersDto,
  OrderResponseDto,
  OrderListItemDto,
  PaginatedOrdersDto,
  DashboardStatsDto,
} from './dto/orders.dto';

@Controller('orders')
export class OrdersController {
  constructor(private ordersService: OrdersService) {}

  private readonly RESTAURANT_ID = process.env.RESTAURANT_ID || 'main-restaurant-id';

  // ==========================================================================
  // ADMIN ENDPOINTS  (all static routes first, then dynamic)
  // ==========================================================================

  @Get('admin/dashboard')               // ← static: registered first ✅
  @UseGuards(JwtAuthGuard, AdminGuard)
  @HttpCode(HttpStatus.OK)
  async getDashboardStats(): Promise<DashboardStatsDto> {
    return this.ordersService.getDashboardStats(this.RESTAURANT_ID);
  }

  @Get('admin/all')                     // ← static: registered second ✅
  @UseGuards(JwtAuthGuard, AdminGuard)
  @HttpCode(HttpStatus.OK)
  async getAdminOrders(
    @Query() filters: AdminOrderFiltersDto,
  ): Promise<PaginatedOrdersDto> {
    return this.ordersService.getAdminOrders(this.RESTAURANT_ID, filters);
  }

  @Get('admin/:orderId')                // ← dynamic: registered AFTER statics ✅
  @UseGuards(JwtAuthGuard, AdminGuard)
  @HttpCode(HttpStatus.OK)
  async getAdminOrderDetails(
    @Param('orderId') orderId: string,
  ): Promise<OrderResponseDto> {
    return this.ordersService.getOrderDetails(orderId, this.RESTAURANT_ID);
  }

  @Put('admin/:orderId/status')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @HttpCode(HttpStatus.OK)
  async updateOrderStatus(
    @CurrentUser() admin: any,
    @Param('orderId') orderId: string,
    @Body() dto: UpdateOrderStatusDto,
  ): Promise<OrderResponseDto> {
    return this.ordersService.updateOrderStatus(
      this.RESTAURANT_ID,
      orderId,
      admin.adminId,
      dto,
    );
  }

  @Post('admin/:orderId/cancel')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @HttpCode(HttpStatus.OK)
  async adminCancelOrder(
    @CurrentUser() admin: any,
    @Param('orderId') orderId: string,
    @Body() body: { reason?: string },
  ): Promise<OrderResponseDto> {
    return this.ordersService.adminCancelOrder(
      this.RESTAURANT_ID,
      orderId,
      admin.adminId,
      body.reason,
    );
  }

  // ==========================================================================
  // CUSTOMER ENDPOINTS
  // ==========================================================================

  @Post('place-order')
  @UseGuards(JwtAuthGuard, CustomerGuard)
  @HttpCode(HttpStatus.CREATED)
  async placeOrder(
    @CurrentUser() user: any,
    @Body() dto: PlaceOrderDto,
  ): Promise<OrderResponseDto> {
    return this.ordersService.placeOrder(user.userId, this.RESTAURANT_ID, dto);
  }

  @Get()
  @UseGuards(JwtAuthGuard, CustomerGuard)
  @HttpCode(HttpStatus.OK)
  async getCustomerOrders(
    @CurrentUser() user: any,
  ): Promise<OrderListItemDto[]> {
    return this.ordersService.getCustomerOrders(user.userId, this.RESTAURANT_ID);
  }

  @Post(':orderId/cancel')
  @UseGuards(JwtAuthGuard, CustomerGuard)
  @HttpCode(HttpStatus.OK)
  async cancelOrder(
    @CurrentUser() user: any,
    @Param('orderId') orderId: string,
  ): Promise<OrderResponseDto> {
    return this.ordersService.cancelOrder(user.userId, orderId, this.RESTAURANT_ID);
  }

  @Get(':orderId')                      // ← dynamic: always last ✅
  @UseGuards(JwtAuthGuard, CustomerGuard)
  @HttpCode(HttpStatus.OK)
  async getOrderDetails(
    @CurrentUser() user: any,
    @Param('orderId') orderId: string,
  ): Promise<OrderResponseDto> {
    return this.ordersService.getOrderDetails(orderId, this.RESTAURANT_ID);
  }
}