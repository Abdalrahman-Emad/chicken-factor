import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../database/prisma.service';
import { OrderResponseDto } from './dto/orders.dto';

interface AuthenticatedSocket extends Socket {
  adminId?: string;
  restaurantId?: string;
  role?: string;
}

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  },
  namespace: '/orders', // WebSocket endpoint: ws://localhost:3001/orders
})
export class OrdersGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(OrdersGateway.name);

  constructor(
    private jwtService: JwtService,
    private prisma: PrismaService,
  ) {}

  // ============================================================================
  // CONNECTION HANDLING
  // ============================================================================

  async handleConnection(client: AuthenticatedSocket) {
    try {
      // Extract token from auth handshake
      const token = client.handshake.auth.token || client.handshake.headers.authorization?.split(' ')[1];

      if (!token) {
        this.logger.warn(`Connection rejected: No token provided`);
        client.disconnect();
        return;
      }

      // Verify JWT token
      const payload = this.jwtService.verify(token);

      // Only admins can connect
      if (payload.type !== 'admin') {
        this.logger.warn(`Connection rejected: Not an admin`);
        client.disconnect();
        return;
      }

      // Verify admin exists and is active
      const admin = await this.prisma.admin.findUnique({
        where: { id: payload.sub },
      });

      if (!admin || !admin.isActive) {
        this.logger.warn(`Connection rejected: Admin not found or inactive`);
        client.disconnect();
        return;
      }

      // Attach admin info to socket
      client.adminId = admin.id;
      client.restaurantId = admin.restaurantId;
      client.role = admin.role;

      // Join restaurant-specific room
      // SUPER_ADMIN joins a global room to receive all notifications
      if (admin.role === 'SUPER_ADMIN') {
        client.join('global');
        this.logger.log(`Super Admin ${admin.email} connected to global room`);
      } else {
        client.join(`restaurant:${admin.restaurantId}`);
        this.logger.log(`Admin ${admin.email} connected to restaurant:${admin.restaurantId}`);
      }

      // Send connection success message
      client.emit('connected', {
        message: 'Connected to order notifications',
        adminId: admin.id,
        restaurantId: admin.restaurantId,
        role: admin.role,
      });

      this.logger.log(`Client connected: ${client.id} (Admin: ${admin.email})`);
    } catch (error) {
      this.logger.error(`Connection error: ${error.message}`);
      client.disconnect();
    }
  }

  handleDisconnect(client: AuthenticatedSocket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  // ============================================================================
  // PING/PONG (Connection Health Check)
  // ============================================================================

  @SubscribeMessage('ping')
  handlePing(client: AuthenticatedSocket) {
    return { event: 'pong', data: { timestamp: new Date() } };
  }

  // ============================================================================
  // NOTIFICATION EMITTERS (Called from OrdersService)
  // ============================================================================

  /**
   * Notify admins about a new order
   */
  notifyNewOrder(order: OrderResponseDto, restaurantId: string) {
    // Emit to restaurant-specific room
    this.server.to(`restaurant:${restaurantId}`).emit('new-order', {
      event: 'new-order',
      data: order,
      timestamp: new Date(),
    });

    // Also emit to SUPER_ADMIN global room
    this.server.to('global').emit('new-order', {
      event: 'new-order',
      data: order,
      timestamp: new Date(),
    });

    this.logger.log(`New order notification sent: ${order.orderNumber}`);
  }

  /**
   * Notify admins about order status update
   */
  notifyOrderUpdate(order: OrderResponseDto, restaurantId: string) {
    this.server.to(`restaurant:${restaurantId}`).emit('order-updated', {
      event: 'order-updated',
      data: order,
      timestamp: new Date(),
    });

    this.server.to('global').emit('order-updated', {
      event: 'order-updated',
      data: order,
      timestamp: new Date(),
    });

    this.logger.log(`Order update notification sent: ${order.orderNumber} -> ${order.status}`);
  }

  /**
   * Notify admins about order cancellation
   */
  notifyOrderCancellation(order: OrderResponseDto, restaurantId: string) {
    this.server.to(`restaurant:${restaurantId}`).emit('order-cancelled', {
      event: 'order-cancelled',
      data: order,
      timestamp: new Date(),
    });

    this.server.to('global').emit('order-cancelled', {
      event: 'order-cancelled',
      data: order,
      timestamp: new Date(),
    });

    this.logger.log(`Order cancellation notification sent: ${order.orderNumber}`);
  }

  /**
   * Send test notification (for testing)
   */
  @SubscribeMessage('test-notification')
  handleTestNotification(client: AuthenticatedSocket) {
    client.emit('test-response', {
      message: 'Test notification received',
      adminId: client.adminId,
      restaurantId: client.restaurantId,
      timestamp: new Date(),
    });

    return { event: 'test-response', data: { success: true } };
  }

  // ============================================================================
  // ADMIN STATS (Real-time Dashboard Stats)
  // ============================================================================

  /**
   * Get real-time order stats for dashboard
   */
  async emitOrderStats(restaurantId: string) {
    const stats = await this.getOrderStats(restaurantId);

    this.server.to(`restaurant:${restaurantId}`).emit('order-stats', {
      event: 'order-stats',
      data: stats,
      timestamp: new Date(),
    });
  }

  private async getOrderStats(restaurantId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [totalToday, pendingCount, confirmedCount, preparingCount] = await Promise.all([
      this.prisma.order.count({
        where: {
          restaurantId,
          createdAt: { gte: today },
        },
      }),
      this.prisma.order.count({
        where: {
          restaurantId,
          status: 'PENDING',
        },
      }),
      this.prisma.order.count({
        where: {
          restaurantId,
          status: 'CONFIRMED',
        },
      }),
      this.prisma.order.count({
        where: {
          restaurantId,
          status: 'PREPARING',
        },
      }),
    ]);

    const todayRevenue = await this.prisma.order.aggregate({
      where: {
        restaurantId,
        createdAt: { gte: today },
        status: { not: 'CANCELLED' },
      },
      _sum: { total: true },
    });

    return {
      totalOrdersToday: totalToday,
      pendingOrders: pendingCount,
      confirmedOrders: confirmedCount,
      preparingOrders: preparingCount,
      todayRevenue: todayRevenue._sum.total?.toNumber() || 0,
    };
  }
}