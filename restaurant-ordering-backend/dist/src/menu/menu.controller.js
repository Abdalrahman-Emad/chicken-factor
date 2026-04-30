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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MenuController = void 0;
const common_1 = require("@nestjs/common");
const menu_service_1 = require("./menu.service");
const menu_dto_1 = require("./dto/menu.dto");
let MenuController = class MenuController {
    menuService;
    constructor(menuService) {
        this.menuService = menuService;
    }
    RESTAURANT_ID = process.env.RESTAURANT_ID || 'main-restaurant-id';
    async getCategories() {
        return this.menuService.getCategories(this.RESTAURANT_ID);
    }
    async getItemsByCategory(categoryId, availableOnly) {
        const showAvailableOnly = availableOnly !== 'false';
        return this.menuService.getItemsByCategory(this.RESTAURANT_ID, categoryId, showAvailableOnly);
    }
    async getMenuItems(filters) {
        return this.menuService.getMenuItems(this.RESTAURANT_ID, filters);
    }
    async getItemDetails(itemId) {
        return this.menuService.getItemDetails(this.RESTAURANT_ID, itemId);
    }
    async searchMenuItems(searchQuery, availableOnly) {
        const showAvailableOnly = availableOnly !== 'false';
        return this.menuService.searchMenuItems(this.RESTAURANT_ID, searchQuery, showAvailableOnly);
    }
};
exports.MenuController = MenuController;
__decorate([
    (0, common_1.Get)('categories'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], MenuController.prototype, "getCategories", null);
__decorate([
    (0, common_1.Get)('categories/:categoryId/items'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Param)('categoryId')),
    __param(1, (0, common_1.Query)('availableOnly')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], MenuController.prototype, "getItemsByCategory", null);
__decorate([
    (0, common_1.Get)('items'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [menu_dto_1.MenuFiltersDto]),
    __metadata("design:returntype", Promise)
], MenuController.prototype, "getMenuItems", null);
__decorate([
    (0, common_1.Get)('items/:itemId'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Param)('itemId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], MenuController.prototype, "getItemDetails", null);
__decorate([
    (0, common_1.Get)('search'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Query)('q')),
    __param(1, (0, common_1.Query)('availableOnly')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], MenuController.prototype, "searchMenuItems", null);
exports.MenuController = MenuController = __decorate([
    (0, common_1.Controller)('menu'),
    __metadata("design:paramtypes", [menu_service_1.MenuService])
], MenuController);
//# sourceMappingURL=menu.controller.js.map