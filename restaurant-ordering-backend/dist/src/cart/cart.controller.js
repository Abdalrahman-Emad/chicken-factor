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
exports.CartController = void 0;
const common_1 = require("@nestjs/common");
const cart_service_1 = require("./cart.service");
const auth_guards_1 = require("../auth/guards/auth.guards");
const auth_decorators_1 = require("../auth/decorators/auth.decorators");
const cart_dto_1 = require("./dto/cart.dto");
let CartController = class CartController {
    cartService;
    constructor(cartService) {
        this.cartService = cartService;
    }
    RESTAURANT_ID = process.env.RESTAURANT_ID || 'main-restaurant-id';
    async getCart(user) {
        return this.cartService.getCart(user.userId, this.RESTAURANT_ID);
    }
    async addToCart(user, dto) {
        return this.cartService.addToCart(user.userId, this.RESTAURANT_ID, dto);
    }
    async updateCartItem(user, cartItemId, dto) {
        return this.cartService.updateCartItem(user.userId, this.RESTAURANT_ID, cartItemId, dto);
    }
    async removeCartItem(user, cartItemId) {
        return this.cartService.removeCartItem(user.userId, this.RESTAURANT_ID, cartItemId);
    }
    async clearCart(user) {
        return this.cartService.clearCart(user.userId, this.RESTAURANT_ID);
    }
    async applyPromoCode(user, dto) {
        return this.cartService.applyPromoCode(user.userId, this.RESTAURANT_ID, dto);
    }
    async removePromoCode(user) {
        return this.cartService.removePromoCode(user.userId, this.RESTAURANT_ID);
    }
    async mergeGuestCart(user, dto) {
        return this.cartService.mergeGuestCart(user.userId, this.RESTAURANT_ID, dto);
    }
    async validateCart(user) {
        return this.cartService.validateCart(user.userId, this.RESTAURANT_ID);
    }
    async calculateGuestCart(dto) {
        return this.cartService.calculateGuestCart(this.RESTAURANT_ID, dto);
    }
};
exports.CartController = CartController;
__decorate([
    (0, common_1.Get)(),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard, auth_guards_1.CustomerGuard),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, auth_decorators_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], CartController.prototype, "getCart", null);
__decorate([
    (0, common_1.Post)('items'),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard, auth_guards_1.CustomerGuard),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    __param(0, (0, auth_decorators_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, cart_dto_1.AddToCartDto]),
    __metadata("design:returntype", Promise)
], CartController.prototype, "addToCart", null);
__decorate([
    (0, common_1.Put)('items/:cartItemId'),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard, auth_guards_1.CustomerGuard),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, auth_decorators_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('cartItemId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, cart_dto_1.UpdateCartItemDto]),
    __metadata("design:returntype", Promise)
], CartController.prototype, "updateCartItem", null);
__decorate([
    (0, common_1.Delete)('items/:cartItemId'),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard, auth_guards_1.CustomerGuard),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, auth_decorators_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('cartItemId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], CartController.prototype, "removeCartItem", null);
__decorate([
    (0, common_1.Delete)(),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard, auth_guards_1.CustomerGuard),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, auth_decorators_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], CartController.prototype, "clearCart", null);
__decorate([
    (0, common_1.Post)('apply-promo'),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard, auth_guards_1.CustomerGuard),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, auth_decorators_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, cart_dto_1.ApplyPromoCodeDto]),
    __metadata("design:returntype", Promise)
], CartController.prototype, "applyPromoCode", null);
__decorate([
    (0, common_1.Delete)('promo'),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard, auth_guards_1.CustomerGuard),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, auth_decorators_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], CartController.prototype, "removePromoCode", null);
__decorate([
    (0, common_1.Post)('merge'),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard, auth_guards_1.CustomerGuard),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, auth_decorators_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, cart_dto_1.MergeGuestCartDto]),
    __metadata("design:returntype", Promise)
], CartController.prototype, "mergeGuestCart", null);
__decorate([
    (0, common_1.Post)('validate'),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard, auth_guards_1.CustomerGuard),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, auth_decorators_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], CartController.prototype, "validateCart", null);
__decorate([
    (0, common_1.Post)('calculate'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [cart_dto_1.CalculateGuestCartDto]),
    __metadata("design:returntype", Promise)
], CartController.prototype, "calculateGuestCart", null);
exports.CartController = CartController = __decorate([
    (0, common_1.Controller)('cart'),
    __metadata("design:paramtypes", [cart_service_1.CartService])
], CartController);
//# sourceMappingURL=cart.controller.js.map