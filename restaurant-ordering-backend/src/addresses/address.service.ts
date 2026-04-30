import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { CreateAddressDto, UpdateAddressDto, AddressResponseDto } from './dto/address.dto';

@Injectable()
export class AddressService {
  constructor(private prisma: PrismaService) {}

  // ============================================================================
  // GET ALL ADDRESSES
  // ============================================================================

  async getAddresses(userId: string): Promise<AddressResponseDto[]> {
    const addresses = await this.prisma.address.findMany({
      where: { userId },
      orderBy: [
        { isDefault: 'desc' }, // Default address first
        { createdAt: 'desc' },
      ],
    });

    return addresses.map(this.formatAddress);
  }

  // ============================================================================
  // CREATE ADDRESS
  // ============================================================================

  async createAddress(userId: string, dto: CreateAddressDto): Promise<AddressResponseDto> {
    // If this is set as default, unset all other defaults
    if (dto.isDefault) {
      await this.prisma.address.updateMany({
        where: { userId },
        data: { isDefault: false },
      });
    }

    // If this is the first address, make it default
    const existingCount = await this.prisma.address.count({
      where: { userId },
    });

    const address = await this.prisma.address.create({
      data: {
        userId,
        label: dto.label || null,
        street: dto.street,
        city: dto.city,
        state: dto.state,
        zipCode: dto.zipCode,
        country: dto.country || 'Egypt',
        isDefault: dto.isDefault || existingCount === 0, // First address is default
        deliveryInstructions: dto.deliveryInstructions || null,
      },
    });

    return this.formatAddress(address);
  }

  // ============================================================================
  // UPDATE ADDRESS
  // ============================================================================

  async updateAddress(
    userId: string,
    addressId: string,
    dto: UpdateAddressDto,
  ): Promise<AddressResponseDto> {
    // Verify ownership
    const address = await this.prisma.address.findFirst({
      where: { id: addressId, userId },
    });

    if (!address) {
      throw new NotFoundException('Address not found');
    }

    const updated = await this.prisma.address.update({
      where: { id: addressId },
      data: {
        label: dto.label !== undefined ? dto.label : address.label,
        street: dto.street || address.street,
        city: dto.city || address.city,
        state: dto.state || address.state,
        zipCode: dto.zipCode || address.zipCode,
        country: dto.country || address.country,
        deliveryInstructions:
          dto.deliveryInstructions !== undefined
            ? dto.deliveryInstructions
            : address.deliveryInstructions,
      },
    });

    return this.formatAddress(updated);
  }

  // ============================================================================
  // DELETE ADDRESS
  // ============================================================================

  async deleteAddress(userId: string, addressId: string): Promise<{ message: string }> {
    // Verify ownership
    const address = await this.prisma.address.findFirst({
      where: { id: addressId, userId },
    });

    if (!address) {
      throw new NotFoundException('Address not found');
    }

    // If deleting default address, set another as default
    if (address.isDefault) {
      const otherAddresses = await this.prisma.address.findMany({
        where: {
          userId,
          id: { not: addressId },
        },
        orderBy: { createdAt: 'desc' },
        take: 1,
      });

      if (otherAddresses.length > 0) {
        await this.prisma.address.update({
          where: { id: otherAddresses[0].id },
          data: { isDefault: true },
        });
      }
    }

    await this.prisma.address.delete({
      where: { id: addressId },
    });

    return { message: 'Address deleted successfully' };
  }

  // ============================================================================
  // SET DEFAULT ADDRESS
  // ============================================================================

  async setDefaultAddress(userId: string, addressId: string): Promise<AddressResponseDto> {
    // Verify ownership
    const address = await this.prisma.address.findFirst({
      where: { id: addressId, userId },
    });

    if (!address) {
      throw new NotFoundException('Address not found');
    }

    // Unset all other defaults
    await this.prisma.address.updateMany({
      where: { userId },
      data: { isDefault: false },
    });

    // Set this as default
    const updated = await this.prisma.address.update({
      where: { id: addressId },
      data: { isDefault: true },
    });

    return this.formatAddress(updated);
  }

  // ============================================================================
  // HELPER METHODS
  // ============================================================================

  private formatAddress(address: any): AddressResponseDto {
    return {
      id: address.id,
      label: address.label,
      street: address.street,
      city: address.city,
      state: address.state,
      zipCode: address.zipCode,
      country: address.country,
      isDefault: address.isDefault,
      deliveryInstructions: address.deliveryInstructions,
      createdAt: address.createdAt,
      updatedAt: address.updatedAt,
    };
  }
}