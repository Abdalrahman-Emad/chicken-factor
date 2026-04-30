import { AddressService } from './address.service';
import { CreateAddressDto, UpdateAddressDto, AddressResponseDto } from './dto/address.dto';
export declare class AddressController {
    private addressService;
    constructor(addressService: AddressService);
    getAddresses(user: any): Promise<AddressResponseDto[]>;
    createAddress(user: any, dto: CreateAddressDto): Promise<AddressResponseDto>;
    updateAddress(user: any, addressId: string, dto: UpdateAddressDto): Promise<AddressResponseDto>;
    deleteAddress(user: any, addressId: string): Promise<{
        message: string;
    }>;
    setDefaultAddress(user: any, addressId: string): Promise<AddressResponseDto>;
}
