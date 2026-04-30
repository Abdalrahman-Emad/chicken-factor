import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../database/prisma.service';
import { EmailService } from '../email/email.service';
import { RegisterCustomerDto, LoginDto, AuthResponseDto, RequestPasswordResetDto, ResetPasswordDto, VerifyEmailDto, RefreshTokenDto, ResendVerificationDto } from './dto/auth.dto';
export declare class AuthService {
    private prisma;
    private jwtService;
    private configService;
    private emailService;
    constructor(prisma: PrismaService, jwtService: JwtService, configService: ConfigService, emailService: EmailService);
    registerCustomer(dto: RegisterCustomerDto): Promise<{
        message: string;
    }>;
    verifyEmail(dto: VerifyEmailDto): Promise<AuthResponseDto>;
    resendVerificationEmail(dto: ResendVerificationDto): Promise<{
        message: string;
    }>;
    loginCustomer(dto: LoginDto): Promise<AuthResponseDto>;
    loginAdmin(dto: LoginDto): Promise<AuthResponseDto>;
    refreshToken(dto: RefreshTokenDto): Promise<AuthResponseDto>;
    requestPasswordReset(dto: RequestPasswordResetDto): Promise<{
        message: string;
    }>;
    resetPassword(dto: ResetPasswordDto): Promise<{
        message: string;
    }>;
    logout(refreshToken: string): Promise<{
        message: string;
    }>;
    private generateTokens;
    private revokeAllUserTokens;
    private revokeAllAdminTokens;
}
