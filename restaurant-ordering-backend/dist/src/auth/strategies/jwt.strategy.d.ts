import { Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../database/prisma.service';
export interface JwtPayload {
    sub: string;
    type: 'customer' | 'admin';
    role?: string;
    restaurantId?: string;
}
declare const JwtStrategy_base: new (...args: any[]) => Strategy;
export declare class JwtStrategy extends JwtStrategy_base {
    private configService;
    private prisma;
    constructor(configService: ConfigService, prisma: PrismaService);
    validate(payload: JwtPayload): Promise<{
        userId: string;
        email: string;
        type: string;
        adminId?: undefined;
        role?: undefined;
        restaurantId?: undefined;
    } | {
        adminId: string;
        email: string;
        type: string;
        role: import(".prisma/client").$Enums.AdminRole;
        restaurantId: string;
        userId?: undefined;
    }>;
}
export {};
