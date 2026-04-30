import { OnGatewayConnection, OnGatewayDisconnect } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../database/prisma.service';
import { OrderResponseDto } from './dto/orders.dto';
interface AuthenticatedSocket extends Socket {
    adminId?: string;
    restaurantId?: string;
    role?: string;
}
export declare class OrdersGateway implements OnGatewayConnection, OnGatewayDisconnect {
    private jwtService;
    private prisma;
    server: Server;
    private readonly logger;
    constructor(jwtService: JwtService, prisma: PrismaService);
    handleConnection(client: AuthenticatedSocket): Promise<void>;
    handleDisconnect(client: AuthenticatedSocket): void;
    handlePing(client: AuthenticatedSocket): {
        event: string;
        data: {
            timestamp: Date;
        };
    };
    notifyNewOrder(order: OrderResponseDto, restaurantId: string): void;
    notifyOrderUpdate(order: OrderResponseDto, restaurantId: string): void;
    notifyOrderCancellation(order: OrderResponseDto, restaurantId: string): void;
    handleTestNotification(client: AuthenticatedSocket): {
        event: string;
        data: {
            success: boolean;
        };
    };
    emitOrderStats(restaurantId: string): Promise<void>;
    private getOrderStats;
}
export {};
