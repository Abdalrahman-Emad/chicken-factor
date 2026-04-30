import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../database/prisma.service';
import { EmailService } from '../email/email.service';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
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
import { TokenType } from '@prisma/client';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
    private emailService: EmailService,
  ) {}

  // ============================================================================
  // CUSTOMER REGISTRATION
  // ============================================================================

  async registerCustomer(dto: RegisterCustomerDto): Promise<{ message: string }> {
    // Check if email already exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(dto.password, 10);

    // Create user
    const user = await this.prisma.user.create({
      data: {
        email: dto.email.toLowerCase(),
        password: hashedPassword,
        firstName: dto.firstName,
        lastName: dto.lastName,
        phone: dto.phone,
        emailVerified: false,
      },
    });

    // Generate verification token
    const verificationToken = randomBytes(32).toString('hex');
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24); // 24 hours

    await this.prisma.token.create({
      data: {
        userId: user.id,
        token: verificationToken,
        type: TokenType.EMAIL_VERIFICATION,
        expiresAt,
      },
    });

    // Send verification email
    await this.emailService.sendVerificationEmail(
      user.email,
      verificationToken,
      user.firstName,
    );

    return {
      message: 'Registration successful! Please check your email to verify your account.',
    };
  }

  // ============================================================================
  // VERIFY EMAIL
  // ============================================================================

  async verifyEmail(dto: VerifyEmailDto): Promise<AuthResponseDto> {
    // Find token
    const tokenRecord = await this.prisma.token.findUnique({
      where: { token: dto.token },
      include: { user: true },
    });

    if (!tokenRecord || tokenRecord.type !== TokenType.EMAIL_VERIFICATION) {
      throw new BadRequestException('Invalid verification token');
    }

    if (tokenRecord.isUsed) {
      throw new BadRequestException('Verification token already used');
    }

    if (tokenRecord.expiresAt < new Date()) {
      throw new BadRequestException('Verification token expired. Please request a new one.');
    }

    if (!tokenRecord.user) {
      throw new NotFoundException('User not found');
    }


    if (!tokenRecord.userId) {
  throw new Error("Token record has no associated userId");
}

const user = await this.prisma.user.update({
  where: { id: tokenRecord.userId }, // الآن TypeScript يعرف إنها string
  data: { emailVerified: true },
});

// واستدعاء revokeAllUserTokens
await this.revokeAllUserTokens(tokenRecord.userId);

    // // Mark email as verified
    // const user = await this.prisma.user.update({
    //   where: { id: tokenRecord.userId },
    //   data: { emailVerified: true },
    // });

    // Mark token as used
    await this.prisma.token.update({
      where: { id: tokenRecord.id },
      data: { isUsed: true },
    });

    // Auto-login: Generate tokens
    const { accessToken, refreshToken } = await this.generateTokens(user.id, 'customer');

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        emailVerified: user.emailVerified,
      },
    };
  }

  // ============================================================================
  // RESEND VERIFICATION EMAIL
  // ============================================================================

  async resendVerificationEmail(dto: ResendVerificationDto): Promise<{ message: string }> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    if (!user) {
      // Don't reveal if user exists or not (security)
      return { message: 'If the email exists, a verification link has been sent.' };
    }

    if (user.emailVerified) {
      throw new BadRequestException('Email already verified');
    }

    // Invalidate old verification tokens
    await this.prisma.token.updateMany({
      where: {
        userId: user.id,
        type: TokenType.EMAIL_VERIFICATION,
        isUsed: false,
      },
      data: { isUsed: true },
    });

    // Generate new token
    const verificationToken = randomBytes(32).toString('hex');
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24);

    await this.prisma.token.create({
      data: {
        userId: user.id,
        token: verificationToken,
        type: TokenType.EMAIL_VERIFICATION,
        expiresAt,
      },
    });

    // Send email
    await this.emailService.sendVerificationEmail(
      user.email,
      verificationToken,
      user.firstName,
    );

    return { message: 'Verification email sent. Please check your inbox.' };
  }

  // ============================================================================
  // CUSTOMER LOGIN
  // ============================================================================

  async loginCustomer(dto: LoginDto): Promise<AuthResponseDto> {
    // Find user
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Check if active
    if (!user.isActive) {
      throw new UnauthorizedException('Account is deactivated. Please contact support.');
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(dto.password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Check email verification
    if (!user.emailVerified) {
      throw new UnauthorizedException(
        'Please verify your email address. Check your inbox or request a new verification link.',
      );
    }

    // Generate tokens
    const { accessToken, refreshToken } = await this.generateTokens(user.id, 'customer');

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        emailVerified: user.emailVerified,
      },
    };
  }

  // ============================================================================
  // ADMIN LOGIN
  // ============================================================================

  async loginAdmin(dto: LoginDto): Promise<AuthResponseDto> {
    const admin = await this.prisma.admin.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    if (!admin) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!admin.isActive) {
      throw new UnauthorizedException('Account is deactivated. Please contact support.');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, admin.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Generate tokens (admin refresh token expires in 24h)
    const { accessToken, refreshToken } = await this.generateTokens(
      admin.id,
      'admin',
      admin.restaurantId,
      admin.role,
    );

    return {
      accessToken,
      refreshToken,
      admin: {
        id: admin.id,
        email: admin.email,
        firstName: admin.firstName,
        lastName: admin.lastName,
        role: admin.role,
        restaurantId: admin.restaurantId,
      },
    };
  }

  // ============================================================================
  // REFRESH TOKEN
  // ============================================================================

  async refreshToken(dto: RefreshTokenDto): Promise<AuthResponseDto> {
    // Find refresh token in database
    const tokenRecord = await this.prisma.token.findUnique({
      where: { token: dto.refreshToken },
      include: { user: true, admin: true },
    });

    
    if (!tokenRecord || tokenRecord.type !== TokenType.REFRESH_TOKEN) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (tokenRecord.isUsed) {
      // Token reuse detected - possible security breach
      // Invalidate all tokens for this user
      if (tokenRecord.userId) {
        await this.revokeAllUserTokens(tokenRecord.userId);
      } else if (tokenRecord.adminId) {
        await this.revokeAllAdminTokens(tokenRecord.adminId);
      }
      throw new UnauthorizedException('Refresh token already used. All sessions have been revoked.');
    }

    if (tokenRecord.expiresAt < new Date()) {
      throw new UnauthorizedException('Refresh token expired. Please login again.');
    }

    // Mark old refresh token as used (rotation)
    await this.prisma.token.update({
      where: { id: tokenRecord.id },
      data: { isUsed: true },
    });

    // Generate new tokens
    let newTokens: { accessToken: string; refreshToken: string };
    let responseData: AuthResponseDto;

    if (tokenRecord.user) {
      // Customer token refresh
      newTokens = await this.generateTokens(tokenRecord.user.id, 'customer');
      responseData = {
        ...newTokens,
        user: {
          id: tokenRecord.user.id,
          email: tokenRecord.user.email,
          firstName: tokenRecord.user.firstName,
          lastName: tokenRecord.user.lastName,
          phone: tokenRecord.user.phone,
          emailVerified: tokenRecord.user.emailVerified,
        },
      };
    } else if (tokenRecord.admin) {
      // Admin token refresh
      newTokens = await this.generateTokens(
        tokenRecord.admin.id,
        'admin',
        tokenRecord.admin.restaurantId,
        tokenRecord.admin.role,
      );
      responseData = {
        ...newTokens,
        admin: {
          id: tokenRecord.admin.id,
          email: tokenRecord.admin.email,
          firstName: tokenRecord.admin.firstName,
          lastName: tokenRecord.admin.lastName,
          role: tokenRecord.admin.role,
          restaurantId: tokenRecord.admin.restaurantId,
        },
      };
    } else {
      throw new UnauthorizedException('Invalid token');
    }

    return responseData;
  }

  

  // ============================================================================
  // PASSWORD RESET REQUEST
  // ============================================================================

  async requestPasswordReset(dto: RequestPasswordResetDto): Promise<{ message: string }> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    // Don't reveal if user exists (security)
    if (!user) {
      return { message: 'If the email exists, a password reset link has been sent.' };
    }

    // Invalidate old reset tokens
    await this.prisma.token.updateMany({
      where: {
        userId: user.id,
        type: TokenType.PASSWORD_RESET,
        isUsed: false,
      },
      data: { isUsed: true },
    });

    // Generate reset token (1 hour expiry)
    const resetToken = randomBytes(32).toString('hex');
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 1);

    await this.prisma.token.create({
      data: {
        userId: user.id,
        token: resetToken,
        type: TokenType.PASSWORD_RESET,
        expiresAt,
      },
    });

    // Send reset email
    await this.emailService.sendPasswordResetEmail(user.email, resetToken, user.firstName);

    return { message: 'Password reset link sent to your email.' };
  }

  // ============================================================================
  // RESET PASSWORD
  // ============================================================================

  async resetPassword(dto: ResetPasswordDto): Promise<{ message: string }> {
    // Find token
    const tokenRecord = await this.prisma.token.findUnique({
      where: { token: dto.token },
      include: { user: true },
    });

    if (!tokenRecord || tokenRecord.type !== TokenType.PASSWORD_RESET) {
      throw new BadRequestException('Invalid reset token');
    }

    if (tokenRecord.isUsed) {
      throw new BadRequestException('Reset token already used');
    }

    if (tokenRecord.expiresAt < new Date()) {
      throw new BadRequestException('Reset token expired. Please request a new one.');
    }

    if (!tokenRecord.user) {
      throw new NotFoundException('User not found');
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(dto.newPassword, 10);



//     if (!tokenRecord.userId) {
//   throw new Error("Token record has no associated userId");
// }

// const user = await this.prisma.user.update({
//   where: { id: tokenRecord.userId }, // الآن TypeScript يعرف إنها string
//   data: { emailVerified: true },
// });

// // واستدعاء revokeAllUserTokens
// await this.revokeAllUserTokens(tokenRecord.userId);
if (!tokenRecord.userId) {
  throw new BadRequestException('Token has no associated user');
}
    // Update password
    await this.prisma.user.update({
      where: { id: tokenRecord.userId },
      data: { password: hashedPassword },
    });

    // Mark token as used
    await this.prisma.token.update({
      where: { id: tokenRecord.id },
      data: { isUsed: true },
    });

    // Revoke all refresh tokens (logout from all devices)
    await this.revokeAllUserTokens(tokenRecord.userId);

    return { message: 'Password reset successful. Please login with your new password.' };
  }

  // ============================================================================
  // LOGOUT
  // ============================================================================

  async logout(refreshToken: string): Promise<{ message: string }> {
    const tokenRecord = await this.prisma.token.findUnique({
      where: { token: refreshToken },
    });

    if (tokenRecord && !tokenRecord.isUsed) {
      await this.prisma.token.update({
        where: { id: tokenRecord.id },
        data: { isUsed: true },
      });
    }

    return { message: 'Logged out successfully' };
  }

  // ============================================================================
  // HELPER METHODS
  // ============================================================================

  private async generateTokens(
    userId: string,
    type: 'customer' | 'admin',
    restaurantId?: string,
    role?: string,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    // Access token payload (15 minutes)
    const accessPayload: any = {
      sub: userId,
      type,
    };

    if (type === 'admin') {
      accessPayload.role = role;
      accessPayload.restaurantId = restaurantId;
    }

    const accessToken = this.jwtService.sign(accessPayload, {
      expiresIn: '15m',
    });

    // Generate refresh token (stored in DB)
    const refreshTokenString = randomBytes(64).toString('hex');
    const refreshExpiresAt = new Date();
    
    if (type === 'customer') {
      refreshExpiresAt.setDate(refreshExpiresAt.getDate() + 7); // 7 days
    } else {
      refreshExpiresAt.setHours(refreshExpiresAt.getHours() + 24); // 24 hours
    }

    await this.prisma.token.create({
      data: {
        userId: type === 'customer' ? userId : null,
        adminId: type === 'admin' ? userId : null,
        token: refreshTokenString,
        type: TokenType.REFRESH_TOKEN,
        expiresAt: refreshExpiresAt,
      },
    });

    return {
      accessToken,
      refreshToken: refreshTokenString,
    };
  }

  private async revokeAllUserTokens(userId: string): Promise<void> {
    await this.prisma.token.updateMany({
      where: {
        userId,
        type: TokenType.REFRESH_TOKEN,
        isUsed: false,
      },
      data: { isUsed: true },
    });
  }

  private async revokeAllAdminTokens(adminId: string): Promise<void> {
    await this.prisma.token.updateMany({
      where: {
        adminId,
        type: TokenType.REFRESH_TOKEN,
        isUsed: false,
      },
      data: { isUsed: true },
    });
  }
}