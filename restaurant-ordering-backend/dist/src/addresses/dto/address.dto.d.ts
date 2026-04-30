export declare class CreateAddressDto {
    label?: string;
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country?: string;
    isDefault?: boolean;
    deliveryInstructions?: string;
}
export declare class UpdateAddressDto {
    label?: string;
    street?: string;
    city?: string;
    state?: string;
    zipCode?: string;
    country?: string;
    deliveryInstructions?: string;
}
export declare class AddressResponseDto {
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
