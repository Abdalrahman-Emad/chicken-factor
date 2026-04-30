import { Injectable, CanActivate, ExecutionContext, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';

// ============================================================================
// JWT AUTH GUARD (Basic authentication check)
// ============================================================================

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  handleRequest(err: any, user: any, info: any) {
    if (err || !user) {
      throw err || new UnauthorizedException('Authentication required');
    }
    return user;
  }
}

// ============================================================================
// CUSTOMER GUARD (Only customers can access)
// ============================================================================

@Injectable()
export class CustomerGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user || user.type !== 'customer') {
      throw new ForbiddenException('This endpoint is only accessible to customers');
    }

    return true;
  }
}

// ============================================================================
// ADMIN GUARD (Only admins can access)
// ============================================================================

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user || user.type !== 'admin') {
      throw new ForbiddenException('This endpoint is only accessible to admins');
    }

    return true;
  }
}

// ============================================================================
// ROLES GUARD (Check specific admin roles)
// ============================================================================

export const ROLES_KEY = 'roles';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user || user.type !== 'admin') {
      throw new ForbiddenException('Admin access required');
    }

    const hasRole = requiredRoles.includes(user.role);
    
    if (!hasRole) {
      throw new ForbiddenException(`Required role: ${requiredRoles.join(' or ')}`);
    }

    return true;
  }
}

// ============================================================================
// RESTAURANT ACCESS GUARD (Admins can only access their own restaurant)
// ============================================================================

@Injectable()
export class RestaurantAccessGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user || user.type !== 'admin') {
      throw new ForbiddenException('Admin access required');
    }

    // SUPER_ADMIN can access all restaurants
    if (user.role === 'SUPER_ADMIN') {
      return true;
    }

    // Check if restaurantId in params matches admin's restaurantId
    const restaurantId = request.params.restaurantId || request.body.restaurantId;

    if (restaurantId && restaurantId !== user.restaurantId) {
      throw new ForbiddenException('You can only access your own restaurant data');
    }

    return true;
  }
}