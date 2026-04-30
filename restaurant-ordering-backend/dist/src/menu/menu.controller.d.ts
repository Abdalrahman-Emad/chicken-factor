import { MenuService } from './menu.service';
import { MenuFiltersDto, CategoryResponseDto, MenuItemListResponseDto, MenuItemDetailResponseDto } from './dto/menu.dto';
export declare class MenuController {
    private menuService;
    constructor(menuService: MenuService);
    private readonly RESTAURANT_ID;
    getCategories(): Promise<CategoryResponseDto[]>;
    getItemsByCategory(categoryId: string, availableOnly?: string): Promise<MenuItemListResponseDto[]>;
    getMenuItems(filters: MenuFiltersDto): Promise<MenuItemListResponseDto[]>;
    getItemDetails(itemId: string): Promise<MenuItemDetailResponseDto>;
    searchMenuItems(searchQuery: string, availableOnly?: string): Promise<MenuItemListResponseDto[]>;
}
