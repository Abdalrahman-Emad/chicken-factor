export declare class RegisterCustomerDto {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    phone: string;
}
export declare class LoginDto {
    email: string;
    password: string;
}
export declare class RequestPasswordResetDto {
    email: string;
}
export declare class ResetPasswordDto {
    token: string;
    newPassword: string;
}
export declare class ResendVerificationDto {
    email: string;
}
export declare class VerifyEmailDto {
    token: string;
}
export declare class RefreshTokenDto {
    refreshToken: string;
}
export declare class AuthResponseDto {
    accessToken: string;
    refreshToken: string;
    user?: {
        id: string;
        email: string;
        firstName: string;
        lastName: string;
        phone: string;
        emailVerified: boolean;
    };
    admin?: {
        id: string;
        email: string;
        firstName: string;
        lastName: string;
        role: string;
        restaurantId: string;
    };
}
