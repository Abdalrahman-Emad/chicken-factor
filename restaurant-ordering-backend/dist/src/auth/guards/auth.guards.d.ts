import { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
declare const JwtAuthGuard_base: import("@nestjs/passport").Type<import("@nestjs/passport").IAuthGuard>;
export declare class JwtAuthGuard extends JwtAuthGuard_base {
    handleRequest(err: any, user: any, info: any): any;
}
export declare class CustomerGuard implements CanActivate {
    canActivate(context: ExecutionContext): boolean;
}
export declare class AdminGuard implements CanActivate {
    canActivate(context: ExecutionContext): boolean;
}
export declare const ROLES_KEY = "roles";
export declare class RolesGuard implements CanActivate {
    private reflector;
    constructor(reflector: Reflector);
    canActivate(context: ExecutionContext): boolean;
}
export declare class RestaurantAccessGuard implements CanActivate {
    canActivate(context: ExecutionContext): boolean;
}
export {};
