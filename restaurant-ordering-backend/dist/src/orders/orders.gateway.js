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
var OrdersGateway_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrdersGateway = void 0;
const websockets_1 = require("@nestjs/websockets");
const socket_io_1 = require("socket.io");
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const prisma_service_1 = require("../database/prisma.service");
let OrdersGateway = OrdersGateway_1 = class OrdersGateway {
    jwtService;
    prisma;
    server;
    logger = new common_1.Logger(OrdersGateway_1.name);
    constructor(jwtService, prisma) {
        this.jwtService = jwtService;
        this.prisma = prisma;
    }
    async handleConnection(client) {
        try {
            const token = client.handshake.auth.token || client.handshake.headers.authorization?.split(' ')[1];
            if (!token) {
                this.logger.warn(`Connection rejected: No token provided`);
                client.disconnect();
                return;
            }
            const payload = this.jwtService.verify(token);
            if (payload.type !== 'admin') {
                this.logger.warn(`Connection rejected: Not an admin`);
                client.disconnect();
                return;
            }
            const admin = await this.prisma.admin.findUnique({
                where: { id: payload.sub },
            });
            if (!admin || !admin.isActive) {
                this.logger.warn(`Connection rejected: Admin not found or inactive`);
                client.disconnect();
                return;
            }
            client.adminId = admin.id;
            client.restaurantId = admin.restaurantId;
            client.role = admin.role;
            if (admin.role === 'SUPER_ADMIN') {
                client.join('global');
                this.logger.log(`Super Admin ${admin.email} connected to global room`);
            }
            else {
                client.join(`restaurant:${admin.restaurantId}`);
                this.logger.log(`Admin ${admin.email} connected to restaurant:${admin.restaurantId}`);
            }
            client.emit('connected', {
                message: 'Connected to order notifications',
                adminId: admin.id,
                restaurantId: admin.restaurantId,
                role: admin.role,
            });
            this.logger.log(`Client connected: ${client.id} (Admin: ${admin.email})`);
        }
        catch (error) {
            this.logger.error(`Connection error: ${error.message}`);
            client.disconnect();
        }
    }
    handleDisconnect(client) {
        this.logger.log(`Client disconnected: ${client.id}`);
    }
    handlePing(client) {
        return { event: 'pong', data: { timestamp: new Date() } };
    }
    notifyNewOrder(order, restaurantId) {
        this.server.to(`restaurant:${restaurantId}`).emit('new-order', {
            event: 'new-order',
            data: order,
            timestamp: new Date(),
        });
        this.server.to('global').emit('new-order', {
            event: 'new-order',
            data: order,
            timestamp: new Date(),
        });
        this.logger.log(`New order notification sent: ${order.orderNumber}`);
    }
    notifyOrderUpdate(order, restaurantId) {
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
    notifyOrderCancellation(order, restaurantId) {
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
    handleTestNotification(client) {
        client.emit('test-response', {
            message: 'Test notification received',
            adminId: client.adminId,
            restaurantId: client.restaurantId,
            timestamp: new Date(),
        });
        return { event: 'test-response', data: { success: true } };
    }
    async emitOrderStats(restaurantId) {
        const stats = await this.getOrderStats(restaurantId);
        this.server.to(`restaurant:${restaurantId}`).emit('order-stats', {
            event: 'order-stats',
            data: stats,
            timestamp: new Date(),
        });
    }
    async getOrderStats(restaurantId) {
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
};
exports.OrdersGateway = OrdersGateway;
__decorate([
    (0, websockets_1.WebSocketServer)(),
    __metadata("design:type", socket_io_1.Server)
], OrdersGateway.prototype, "server", void 0);
__decorate([
    (0, websockets_1.SubscribeMessage)('ping'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], OrdersGateway.prototype, "handlePing", null);
__decorate([
    (0, websockets_1.SubscribeMessage)('test-notification'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], OrdersGateway.prototype, "handleTestNotification", null);
exports.OrdersGateway = OrdersGateway = OrdersGateway_1 = __decorate([
    (0, websockets_1.WebSocketGateway)({
        cors: {
            origin: process.env.FRONTEND_URL || 'http://localhost:3000',
            credentials: true,
        },
        namespace: '/orders',
    }),
    __metadata("design:paramtypes", [jwt_1.JwtService,
        prisma_service_1.PrismaService])
], OrdersGateway);
//# sourceMappingURL=orders.gateway.js.map