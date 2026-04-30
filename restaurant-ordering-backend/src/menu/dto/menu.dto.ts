import { IsOptional, IsBoolean, IsString, IsUUID } from 'class-validator';
import { Transform } from 'class-transformer';

// ============================================================================
// QUERY FILTERS FOR MENU ITEMS
// ============================================================================

export class MenuFiltersDto {
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  vegetarian?: boolean;

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  vegan?: boolean;

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  glutenFree?: boolean;

  @IsOptional()
  @Transform(({ value }) => value === 'true' || value === true)
  @IsBoolean()
  availableOnly?: boolean = true; // Default: only show available items
}

// ============================================================================
// RESPONSE DTOs (for type safety and documentation)
// ============================================================================

export class ModifierResponseDto {
  id: string;
  name: string;
  price: number;
  category: string | null;
  isAvailable: boolean;
}

export class VariantResponseDto {
  id: string;
  name: string;
  priceModifier: number;
  isAvailable: boolean;
  displayOrder: number;
}

export class CategoryResponseDto {
  id: string;
  name: string;
  description: string | null;
  displayOrder: number;
  itemCount?: number; // Optional: count of items in category
}

export class MenuItemDetailResponseDto {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image: string | null;
  isAvailable: boolean;
  isVegetarian: boolean;
  isVegan: boolean;
  isGlutenFree: boolean;
  allergens: string[];
  preparationTime: number | null;
  displayOrder: number;
  category: {
    id: string;
    name: string;
  };
  variants: VariantResponseDto[];
  modifiers: ModifierResponseDto[];
}

export class MenuItemListResponseDto {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image: string | null;
  isAvailable: boolean;
  isVegetarian: boolean;
  isVegan: boolean;
  isGlutenFree: boolean;
  preparationTime: number | null;
  category: {
    id: string;
    name: string;
  };
}