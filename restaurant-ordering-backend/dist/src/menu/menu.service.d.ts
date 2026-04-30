import { PrismaService } from '../database/prisma.service';
import { MenuFiltersDto, CategoryResponseDto, MenuItemListResponseDto, MenuItemDetailResponseDto } from './dto/menu.dto';
export declare class MenuService {
    private prisma;
    constructor(prisma: PrismaService);
    getCategories(restaurantId: string): Promise<CategoryResponseDto[]>;
    getMenuItems(restaurantId: string, filters: MenuFiltersDto): Promise<MenuItemListResponseDto[]>;
    getItemsByCategory(restaurantId: string, categoryId: string, availableOnly?: boolean): Promise<MenuItemListResponseDto[]>;
    getItemDetails(restaurantId: string, itemId: string): Promise<MenuItemDetailResponseDto>;
    searchMenuItems(restaurantId: string, searchQuery: string, availableOnly?: boolean): Promise<MenuItemListResponseDto[]>;
}
