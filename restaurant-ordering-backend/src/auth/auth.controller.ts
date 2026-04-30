import {
  Controller,
  Post,
  Body,
  Get,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import {
  RegisterCustomerDto,
  LoginDto,
  AuthResponseDto,
  RequestPasswordResetDto,
  ResetPasswordDto,
  VerifyEmailDto,
  RefreshTokenDto,
  ResendVerificationDto,
} from './dto/auth.dto';
import { JwtAuthGuard, CustomerGuard, AdminGuard } from './guards/auth.guards';
import { CurrentUser } from './decorators/auth.decorators';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  // ============================================================================
  // CUSTOMER ROUTES
  // ============================================================================

  @Post('customer/register')
  @HttpCode(HttpStatus.CREATED)
  async registerCustomer(@Body() dto: RegisterCustomerDto) {
    return this.authService.registerCustomer(dto);
  }

  @Post('customer/login')
  @HttpCode(HttpStatus.OK)
  async loginCustomer(@Body() dto: LoginDto): Promise<AuthResponseDto> {
    return this.authService.loginCustomer(dto);
  }

  @Post('customer/verify-email')
  @HttpCode(HttpStatus.OK)
  async verifyEmail(@Body() dto: VerifyEmailDto): Promise<AuthResponseDto> {
    return this.authService.verifyEmail(dto);
  }

  @Post('customer/resend-verification')
  @HttpCode(HttpStatus.OK)
  async resendVerification(@Body() dto: ResendVerificationDto) {
    return this.authService.resendVerificationEmail(dto);
  }

  @Get('customer/me')
  @UseGuards(JwtAuthGuard, CustomerGuard)
  async getCustomerProfile(@CurrentUser() user: any) {
    return {
      id: user.userId,
      email: user.email,
      type: user.type,
    };
  }

  // ============================================================================
  // ADMIN ROUTES
  // ============================================================================

  @Post('admin/login')
  @HttpCode(HttpStatus.OK)
  async loginAdmin(@Body() dto: LoginDto): Promise<AuthResponseDto> {
    return this.authService.loginAdmin(dto);
  }

  @Get('admin/me')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async getAdminProfile(@CurrentUser() admin: any) {
    return {
      id: admin.adminId,
      email: admin.email,
      type: admin.type,
      role: admin.role,
      restaurantId: admin.restaurantId,
    };
  }

  // ============================================================================
  // SHARED ROUTES
  // ============================================================================

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refreshToken(@Body() dto: RefreshTokenDto): Promise<AuthResponseDto> {
    return this.authService.refreshToken(dto);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@Body() dto: RefreshTokenDto) {
    return this.authService.logout(dto.refreshToken);
  }

  // ============================================================================
  // PASSWORD RESET
  // ============================================================================

  @Post('password-reset/request')
  @HttpCode(HttpStatus.OK)
  async requestPasswordReset(@Body() dto: RequestPasswordResetDto) {
    return this.authService.requestPasswordReset(dto);
  }

  @Post('password-reset/confirm')
  @HttpCode(HttpStatus.OK)
  async resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }
}