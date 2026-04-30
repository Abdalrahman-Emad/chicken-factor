import { IsEmail, IsNotEmpty, IsString, MinLength, Matches } from 'class-validator';

// ============================================================================
// CUSTOMER REGISTRATION
// ============================================================================

export class RegisterCustomerDto {
  @IsEmail({}, { message: 'Please provide a valid email address' })
  @IsNotEmpty({ message: 'Email is required' })
  email: string;

  @IsString()
  @IsNotEmpty({ message: 'Password is required' })
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  password: string;

  @IsString()
  @IsNotEmpty({ message: 'First name is required' })
  firstName: string;

  @IsString()
  @IsNotEmpty({ message: 'Last name is required' })
  lastName: string;

  @IsString()
  @IsNotEmpty({ message: 'Phone number is required' })
  @Matches(/^01[0125][0-9]{8}$/, {
    message: 'Please provide a valid Egyptian phone number (e.g., 01012345678)',
  })
  phone: string;
}

// ============================================================================
// LOGIN
// ============================================================================

export class LoginDto {
  @IsEmail({}, { message: 'Please provide a valid email address' })
  @IsNotEmpty({ message: 'Email is required' })
  email: string;

  @IsString()
  @IsNotEmpty({ message: 'Password is required' })
  password: string;
}

// ============================================================================
// PASSWORD RESET REQUEST
// ============================================================================

export class RequestPasswordResetDto {
  @IsEmail({}, { message: 'Please provide a valid email address' })
  @IsNotEmpty({ message: 'Email is required' })
  email: string;
}

// ============================================================================
// PASSWORD RESET CONFIRMATION
// ============================================================================

export class ResetPasswordDto {
  @IsString()
  @IsNotEmpty({ message: 'Reset token is required' })
  token: string;

  @IsString()
  @IsNotEmpty({ message: 'New password is required' })
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  newPassword: string;
}

// ============================================================================
// RESEND VERIFICATION EMAIL
// ============================================================================

export class ResendVerificationDto {
  @IsEmail({}, { message: 'Please provide a valid email address' })
  @IsNotEmpty({ message: 'Email is required' })
  email: string;
}

// ============================================================================
// VERIFY EMAIL
// ============================================================================

export class VerifyEmailDto {
  @IsString()
  @IsNotEmpty({ message: 'Verification token is required' })
  token: string;
}

// ============================================================================
// REFRESH TOKEN
// ============================================================================

export class RefreshTokenDto {
  @IsString()
  @IsNotEmpty({ message: 'Refresh token is required' })
  refreshToken: string;
}

// ============================================================================
// AUTH RESPONSE (what we return to client)
// ============================================================================

export class AuthResponseDto {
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