export declare class MenuFiltersDto {
    categoryId?: string;
    search?: string;
    vegetarian?: boolean;
    vegan?: boolean;
    glutenFree?: boolean;
    availableOnly?: boolean;
}
export declare class ModifierResponseDto {
    id: string;
    name: string;
    price: number;
    category: string | null;
    isAvailable: boolean;
}
export declare class VariantResponseDto {
    id: string;
    name: string;
    priceModifier: number;
    isAvailable: boolean;
    displayOrder: number;
}
export declare class CategoryResponseDto {
    id: string;
    name: string;
    description: string | null;
    displayOrder: number;
    itemCount?: number;
}
export declare class MenuItemDetailResponseDto {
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
export declare class MenuItemListResponseDto {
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
