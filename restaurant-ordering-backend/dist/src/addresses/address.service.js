"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AddressService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../database/prisma.service");
let AddressService = class AddressService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async getAddresses(userId) {
        const addresses = await this.prisma.address.findMany({
            where: { userId },
            orderBy: [
                { isDefault: 'desc' },
                { createdAt: 'desc' },
            ],
        });
        return addresses.map(this.formatAddress);
    }
    async createAddress(userId, dto) {
        if (dto.isDefault) {
            await this.prisma.address.updateMany({
                where: { userId },
                data: { isDefault: false },
            });
        }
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
                isDefault: dto.isDefault || existingCount === 0,
                deliveryInstructions: dto.deliveryInstructions || null,
            },
        });
        return this.formatAddress(address);
    }
    async updateAddress(userId, addressId, dto) {
        const address = await this.prisma.address.findFirst({
            where: { id: addressId, userId },
        });
        if (!address) {
            throw new common_1.NotFoundException('Address not found');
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
                deliveryInstructions: dto.deliveryInstructions !== undefined
                    ? dto.deliveryInstructions
                    : address.deliveryInstructions,
            },
        });
        return this.formatAddress(updated);
    }
    async deleteAddress(userId, addressId) {
        const address = await this.prisma.address.findFirst({
            where: { id: addressId, userId },
        });
        if (!address) {
            throw new common_1.NotFoundException('Address not found');
        }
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
    async setDefaultAddress(userId, addressId) {
        const address = await this.prisma.address.findFirst({
            where: { id: addressId, userId },
        });
        if (!address) {
            throw new common_1.NotFoundException('Address not found');
        }
        await this.prisma.address.updateMany({
            where: { userId },
            data: { isDefault: false },
        });
        const updated = await this.prisma.address.update({
            where: { id: addressId },
            data: { isDefault: true },
        });
        return this.formatAddress(updated);
    }
    formatAddress(address) {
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
};
exports.AddressService = AddressService;
exports.AddressService = AddressService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], AddressService);
//# sourceMappingURL=address.service.js.map