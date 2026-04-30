import { PrismaService } from '../database/prisma.service';
import { CreateAddressDto, UpdateAddressDto, AddressResponseDto } from './dto/address.dto';
export declare class AddressService {
    private prisma;
    constructor(prisma: PrismaService);
    getAddresses(userId: string): Promise<AddressResponseDto[]>;
    createAddress(userId: string, dto: CreateAddressDto): Promise<AddressResponseDto>;
    updateAddress(userId: string, addressId: string, dto: UpdateAddressDto): Promise<AddressResponseDto>;
    deleteAddress(userId: string, addressId: string): Promise<{
        message: string;
    }>;
    setDefaultAddress(userId: string, addressId: string): Promise<AddressResponseDto>;
    private formatAddress;
}
