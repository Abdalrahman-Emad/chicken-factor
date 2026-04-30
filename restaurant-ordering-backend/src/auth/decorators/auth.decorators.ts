import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';

// ============================================================================
// CURRENT USER DECORATOR (Get logged-in customer)
// ============================================================================

export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);

// ============================================================================
// CURRENT ADMIN DECORATOR (Get logged-in admin)
// ============================================================================

export const CurrentAdmin = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);

// ============================================================================
// ROLES DECORATOR (Specify required roles)
// ============================================================================

export const Roles = (...roles: string[]) => SetMetadata('roles', roles);