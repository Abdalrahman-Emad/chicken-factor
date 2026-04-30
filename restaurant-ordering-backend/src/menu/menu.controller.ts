import { Controller, Get, Param, Query, HttpCode, HttpStatus } from '@nestjs/common';
import { MenuService } from './menu.service';
import {
  MenuFiltersDto,
  CategoryResponseDto,
  MenuItemListResponseDto,
  MenuItemDetailResponseDto,
} from './dto/menu.dto';

@Controller('menu')
export class MenuController {
  constructor(private menuService: MenuService) {}

  // For now, we'll hardcode the restaurantId
  // Later, we can extract it from subdomain or path parameter
  private readonly RESTAURANT_ID = process.env.RESTAURANT_ID || 'main-restaurant-id';

  // ============================================================================
  // GET ALL CATEGORIES
  // ============================================================================

  @Get('categories')
  @HttpCode(HttpStatus.OK)
  async getCategories(): Promise<CategoryResponseDto[]> {
    return this.menuService.getCategories(this.RESTAURANT_ID);
  }

  // ============================================================================
  // GET ITEMS BY CATEGORY
  // ============================================================================

  @Get('categories/:categoryId/items')
  @HttpCode(HttpStatus.OK)
  async getItemsByCategory(
    @Param('categoryId') categoryId: string,
    @Query('availableOnly') availableOnly?: string,
  ): Promise<MenuItemListResponseDto[]> {
    const showAvailableOnly = availableOnly !== 'false'; // Default true
    return this.menuService.getItemsByCategory(
      this.RESTAURANT_ID,
      categoryId,
      showAvailableOnly,
    );
  }

  // ============================================================================
  // GET ALL MENU ITEMS (with filters)
  // ============================================================================

  @Get('items')
  @HttpCode(HttpStatus.OK)
  async getMenuItems(
    @Query() filters: MenuFiltersDto,
  ): Promise<MenuItemListResponseDto[]> {
    return this.menuService.getMenuItems(this.RESTAURANT_ID, filters);
  }

  // ============================================================================
  // GET SINGLE ITEM DETAILS
  // ============================================================================

  @Get('items/:itemId')
  @HttpCode(HttpStatus.OK)
  async getItemDetails(
    @Param('itemId') itemId: string,
  ): Promise<MenuItemDetailResponseDto> {
    return this.menuService.getItemDetails(this.RESTAURANT_ID, itemId);
  }

  // ============================================================================
  // SEARCH MENU ITEMS
  // ============================================================================

  @Get('search')
  @HttpCode(HttpStatus.OK)
  async searchMenuItems(
    @Query('q') searchQuery: string,
    @Query('availableOnly') availableOnly?: string,
  ): Promise<MenuItemListResponseDto[]> {
    const showAvailableOnly = availableOnly !== 'false'; // Default true
    return this.menuService.searchMenuItems(
      this.RESTAURANT_ID,
      searchQuery,
      showAvailableOnly,
    );
  }
}