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
exports.MenuService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../database/prisma.service");
let MenuService = class MenuService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async getCategories(restaurantId) {
        const categories = await this.prisma.category.findMany({
            where: {
                restaurantId,
                isActive: true,
            },
            orderBy: {
                displayOrder: 'asc',
            },
            include: {
                _count: {
                    select: { menuItems: true },
                },
            },
        });
        return categories.map((category) => ({
            id: category.id,
            name: category.name,
            description: category.description,
            displayOrder: category.displayOrder,
            itemCount: category._count.menuItems,
        }));
    }
    async getMenuItems(restaurantId, filters) {
        const where = {
            restaurantId,
            isAvailable: filters.availableOnly ? true : undefined,
        };
        if (filters.categoryId) {
            where.categoryId = filters.categoryId;
        }
        if (filters.vegetarian) {
            where.isVegetarian = true;
        }
        if (filters.vegan) {
            where.isVegan = true;
        }
        if (filters.glutenFree) {
            where.isGlutenFree = true;
        }
        if (filters.search) {
            where.OR = [
                { name: { contains: filters.search, mode: 'insensitive' } },
                { description: { contains: filters.search, mode: 'insensitive' } },
            ];
        }
        const items = await this.prisma.menuItem.findMany({
            where,
            include: {
                category: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
            },
            orderBy: [
                { displayOrder: 'asc' },
                { name: 'asc' },
            ],
        });
        return items.map((item) => ({
            id: item.id,
            name: item.name,
            description: item.description,
            price: item.price.toNumber(),
            image: item.image,
            isAvailable: item.isAvailable,
            isVegetarian: item.isVegetarian,
            isVegan: item.isVegan,
            isGlutenFree: item.isGlutenFree,
            preparationTime: item.preparationTime,
            category: item.category,
        }));
    }
    async getItemsByCategory(restaurantId, categoryId, availableOnly = true) {
        const category = await this.prisma.category.findFirst({
            where: {
                id: categoryId,
                restaurantId,
                isActive: true,
            },
        });
        if (!category) {
            throw new common_1.NotFoundException('Category not found');
        }
        const items = await this.prisma.menuItem.findMany({
            where: {
                categoryId,
                restaurantId,
                isAvailable: availableOnly ? true : undefined,
            },
            include: {
                category: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
            },
            orderBy: [
                { displayOrder: 'asc' },
                { name: 'asc' },
            ],
        });
        return items.map((item) => ({
            id: item.id,
            name: item.name,
            description: item.description,
            price: item.price.toNumber(),
            image: item.image,
            isAvailable: item.isAvailable,
            isVegetarian: item.isVegetarian,
            isVegan: item.isVegan,
            isGlutenFree: item.isGlutenFree,
            preparationTime: item.preparationTime,
            category: item.category,
        }));
    }
    async getItemDetails(restaurantId, itemId) {
        const item = await this.prisma.menuItem.findFirst({
            where: {
                id: itemId,
                restaurantId,
            },
            include: {
                category: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
                variants: {
                    orderBy: {
                        displayOrder: 'asc',
                    },
                },
                menuItemModifiers: {
                    include: {
                        modifier: true,
                    },
                },
            },
        });
        if (!item) {
            throw new common_1.NotFoundException('Menu item not found');
        }
        const modifiers = item.menuItemModifiers
            .map((mim) => ({
            id: mim.modifier.id,
            name: mim.modifier.name,
            price: mim.modifier.price.toNumber(),
            category: mim.modifier.category,
            isAvailable: mim.modifier.isAvailable,
        }))
            .sort((a, b) => a.name.localeCompare(b.name));
        return {
            id: item.id,
            name: item.name,
            description: item.description,
            price: item.price.toNumber(),
            image: item.image,
            isAvailable: item.isAvailable,
            isVegetarian: item.isVegetarian,
            isVegan: item.isVegan,
            isGlutenFree: item.isGlutenFree,
            allergens: item.allergens,
            preparationTime: item.preparationTime,
            displayOrder: item.displayOrder,
            category: item.category,
            variants: item.variants.map((v) => ({
                id: v.id,
                name: v.name,
                priceModifier: v.priceModifier.toNumber(),
                isAvailable: v.isAvailable,
                displayOrder: v.displayOrder,
            })),
            modifiers,
        };
    }
    async searchMenuItems(restaurantId, searchQuery, availableOnly = true) {
        if (!searchQuery || searchQuery.trim().length === 0) {
            return [];
        }
        const items = await this.prisma.menuItem.findMany({
            where: {
                restaurantId,
                isAvailable: availableOnly ? true : undefined,
                OR: [
                    { name: { contains: searchQuery, mode: 'insensitive' } },
                    { description: { contains: searchQuery, mode: 'insensitive' } },
                ],
            },
            include: {
                category: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
            },
            orderBy: [
                { displayOrder: 'asc' },
                { name: 'asc' },
            ],
        });
        return items.map((item) => ({
            id: item.id,
            name: item.name,
            description: item.description,
            price: item.price.toNumber(),
            image: item.image,
            isAvailable: item.isAvailable,
            isVegetarian: item.isVegetarian,
            isVegan: item.isVegan,
            isGlutenFree: item.isGlutenFree,
            preparationTime: item.preparationTime,
            category: item.category,
        }));
    }
};
exports.MenuService = MenuService;
exports.MenuService = MenuService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], MenuService);
//# sourceMappingURL=menu.service.js.map