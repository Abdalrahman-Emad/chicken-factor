import { IsNotEmpty, IsString, IsOptional, IsBoolean } from 'class-validator';

// ============================================================================
// CREATE ADDRESS
// ============================================================================

export class CreateAddressDto {
  @IsOptional()
  @IsString()
  label?: string; // "Home", "Office", etc.

  @IsString()
  @IsNotEmpty({ message: 'Street address is required' })
  street: string;

  @IsString()
  @IsNotEmpty({ message: 'City is required' })
  city: string;

  @IsString()
  @IsNotEmpty({ message: 'State is required' })
  state: string;

  @IsString()
  @IsNotEmpty({ message: 'Zip code is required' })
  zipCode: string;

  @IsOptional()
  @IsString()
  country?: string; // Default: "USA"

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;

  @IsOptional()
  @IsString()
  deliveryInstructions?: string;
}

// ============================================================================
// UPDATE ADDRESS
// ============================================================================

export class UpdateAddressDto {
  @IsOptional()
  @IsString()
  label?: string;

  @IsOptional()
  @IsString()
  street?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  state?: string;

  @IsOptional()
  @IsString()
  zipCode?: string;

  @IsOptional()
  @IsString()
  country?: string;

  @IsOptional()
  @IsString()
  deliveryInstructions?: string;
}

// ============================================================================
// RESPONSE DTO
// ============================================================================

export class AddressResponseDto {
  id: string;
  label: string | null;
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  isDefault: boolean;
  deliveryInstructions: string | null;
  createdAt: Date;
  updatedAt: Date;
}