import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import {
  MenuFiltersDto,
  CategoryResponseDto,
  MenuItemListResponseDto,
  MenuItemDetailResponseDto,
} from './dto/menu.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class MenuService {
  constructor(private prisma: PrismaService) {}

  // ============================================================================
  // GET ALL CATEGORIES
  // ============================================================================

  async getCategories(restaurantId: string): Promise<CategoryResponseDto[]> {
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

  // ============================================================================
  // GET MENU ITEMS (with filters)
  // ============================================================================

  async getMenuItems(
    restaurantId: string,
    filters: MenuFiltersDto,
  ): Promise<MenuItemListResponseDto[]> {
    // Build where clause based on filters
    const where: Prisma.MenuItemWhereInput = {
      restaurantId,
      isAvailable: filters.availableOnly ? true : undefined,
    };

    // Category filter
    if (filters.categoryId) {
      where.categoryId = filters.categoryId;
    }

    // Dietary filters
    if (filters.vegetarian) {
      where.isVegetarian = true;
    }
    if (filters.vegan) {
      where.isVegan = true;
    }
    if (filters.glutenFree) {
      where.isGlutenFree = true;
    }

    // Search filter (name or description)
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

  // ============================================================================
  // GET ITEMS BY CATEGORY
  // ============================================================================

  async getItemsByCategory(
    restaurantId: string,
    categoryId: string,
    availableOnly: boolean = true,
  ): Promise<MenuItemListResponseDto[]> {
    // Verify category exists and belongs to restaurant
    const category = await this.prisma.category.findFirst({
      where: {
        id: categoryId,
        restaurantId,
        isActive: true,
      },
    });

    if (!category) {
      throw new NotFoundException('Category not found');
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

  // ============================================================================
  // GET SINGLE ITEM DETAILS (with variants and modifiers)
  // ============================================================================

  async getItemDetails(
    restaurantId: string,
    itemId: string,
  ): Promise<MenuItemDetailResponseDto> {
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
      throw new NotFoundException('Menu item not found');
    }

    // Extract modifiers from join table
    const modifiers = item.menuItemModifiers
      .map((mim) => ({
        id: mim.modifier.id,
        name: mim.modifier.name,
        price: mim.modifier.price.toNumber(),
        category: mim.modifier.category,
        isAvailable: mim.modifier.isAvailable,
      }))
      .sort((a, b) => a.name.localeCompare(b.name)); // Sort alphabetically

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

  // ============================================================================
  // SEARCH MENU ITEMS
  // ============================================================================

  async searchMenuItems(
    restaurantId: string,
    searchQuery: string,
    availableOnly: boolean = true,
  ): Promise<MenuItemListResponseDto[]> {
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
}