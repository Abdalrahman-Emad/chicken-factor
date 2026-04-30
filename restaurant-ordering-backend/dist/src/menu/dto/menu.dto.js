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
exports.MenuItemListResponseDto = exports.MenuItemDetailResponseDto = exports.CategoryResponseDto = exports.VariantResponseDto = exports.ModifierResponseDto = exports.MenuFiltersDto = void 0;
const class_validator_1 = require("class-validator");
const class_transformer_1 = require("class-transformer");
class MenuFiltersDto {
    categoryId;
    search;
    vegetarian;
    vegan;
    glutenFree;
    availableOnly = true;
}
exports.MenuFiltersDto = MenuFiltersDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], MenuFiltersDto.prototype, "categoryId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], MenuFiltersDto.prototype, "search", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Transform)(({ value }) => value === 'true' || value === true),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], MenuFiltersDto.prototype, "vegetarian", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Transform)(({ value }) => value === 'true' || value === true),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], MenuFiltersDto.prototype, "vegan", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Transform)(({ value }) => value === 'true' || value === true),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], MenuFiltersDto.prototype, "glutenFree", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Transform)(({ value }) => value === 'true' || value === true),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], MenuFiltersDto.prototype, "availableOnly", void 0);
class ModifierResponseDto {
    id;
    name;
    price;
    category;
    isAvailable;
}
exports.ModifierResponseDto = ModifierResponseDto;
class VariantResponseDto {
    id;
    name;
    priceModifier;
    isAvailable;
    displayOrder;
}
exports.VariantResponseDto = VariantResponseDto;
class CategoryResponseDto {
    id;
    name;
    description;
    displayOrder;
    itemCount;
}
exports.CategoryResponseDto = CategoryResponseDto;
class MenuItemDetailResponseDto {
    id;
    name;
    description;
    price;
    image;
    isAvailable;
    isVegetarian;
    isVegan;
    isGlutenFree;
    allergens;
    preparationTime;
    displayOrder;
    category;
    variants;
    modifiers;
}
exports.MenuItemDetailResponseDto = MenuItemDetailResponseDto;
class MenuItemListResponseDto {
    id;
    name;
    description;
    price;
    image;
    isAvailable;
    isVegetarian;
    isVegan;
    isGlutenFree;
    preparationTime;
    category;
}
exports.MenuItemListResponseDto = MenuItemListResponseDto;
//# sourceMappingURL=menu.dto.js.map