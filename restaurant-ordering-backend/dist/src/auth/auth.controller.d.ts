import { AuthService } from './auth.service';
import { RegisterCustomerDto, LoginDto, AuthResponseDto, RequestPasswordResetDto, ResetPasswordDto, VerifyEmailDto, RefreshTokenDto, ResendVerificationDto } from './dto/auth.dto';
export declare class AuthController {
    private authService;
    constructor(authService: AuthService);
    registerCustomer(dto: RegisterCustomerDto): Promise<{
        message: string;
    }>;
    loginCustomer(dto: LoginDto): Promise<AuthResponseDto>;
    verifyEmail(dto: VerifyEmailDto): Promise<AuthResponseDto>;
    resendVerification(dto: ResendVerificationDto): Promise<{
        message: string;
    }>;
    getCustomerProfile(user: any): Promise<{
        id: any;
        email: any;
        type: any;
    }>;
    loginAdmin(dto: LoginDto): Promise<AuthResponseDto>;
    getAdminProfile(admin: any): Promise<{
        id: any;
        email: any;
        type: any;
        role: any;
        restaurantId: any;
    }>;
    refreshToken(dto: RefreshTokenDto): Promise<AuthResponseDto>;
    logout(dto: RefreshTokenDto): Promise<{
        message: string;
    }>;
    requestPasswordReset(dto: RequestPasswordResetDto): Promise<{
        message: string;
    }>;
    resetPassword(dto: ResetPasswordDto): Promise<{
        message: string;
    }>;
}
