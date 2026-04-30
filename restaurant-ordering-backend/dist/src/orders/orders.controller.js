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
exports.OrdersController = void 0;
const common_1 = require("@nestjs/common");
const orders_service_1 = require("./orders.service");
const auth_guards_1 = require("../auth/guards/auth.guards");
const auth_decorators_1 = require("../auth/decorators/auth.decorators");
const orders_dto_1 = require("./dto/orders.dto");
let OrdersController = class OrdersController {
    ordersService;
    constructor(ordersService) {
        this.ordersService = ordersService;
    }
    RESTAURANT_ID = process.env.RESTAURANT_ID || 'main-restaurant-id';
    async getDashboardStats() {
        return this.ordersService.getDashboardStats(this.RESTAURANT_ID);
    }
    async getAdminOrders(filters) {
        return this.ordersService.getAdminOrders(this.RESTAURANT_ID, filters);
    }
    async getAdminOrderDetails(orderId) {
        return this.ordersService.getOrderDetails(orderId, this.RESTAURANT_ID);
    }
    async updateOrderStatus(admin, orderId, dto) {
        return this.ordersService.updateOrderStatus(this.RESTAURANT_ID, orderId, admin.adminId, dto);
    }
    async adminCancelOrder(admin, orderId, body) {
        return this.ordersService.adminCancelOrder(this.RESTAURANT_ID, orderId, admin.adminId, body.reason);
    }
    async placeOrder(user, dto) {
        return this.ordersService.placeOrder(user.userId, this.RESTAURANT_ID, dto);
    }
    async getCustomerOrders(user) {
        return this.ordersService.getCustomerOrders(user.userId, this.RESTAURANT_ID);
    }
    async cancelOrder(user, orderId) {
        return this.ordersService.cancelOrder(user.userId, orderId, this.RESTAURANT_ID);
    }
    async getOrderDetails(user, orderId) {
        return this.ordersService.getOrderDetails(orderId, this.RESTAURANT_ID);
    }
};
exports.OrdersController = OrdersController;
__decorate([
    (0, common_1.Get)('admin/dashboard'),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard, auth_guards_1.AdminGuard),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], OrdersController.prototype, "getDashboardStats", null);
__decorate([
    (0, common_1.Get)('admin/all'),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard, auth_guards_1.AdminGuard),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [orders_dto_1.AdminOrderFiltersDto]),
    __metadata("design:returntype", Promise)
], OrdersController.prototype, "getAdminOrders", null);
__decorate([
    (0, common_1.Get)('admin/:orderId'),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard, auth_guards_1.AdminGuard),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Param)('orderId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], OrdersController.prototype, "getAdminOrderDetails", null);
__decorate([
    (0, common_1.Put)('admin/:orderId/status'),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard, auth_guards_1.AdminGuard),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, auth_decorators_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('orderId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, orders_dto_1.UpdateOrderStatusDto]),
    __metadata("design:returntype", Promise)
], OrdersController.prototype, "updateOrderStatus", null);
__decorate([
    (0, common_1.Post)('admin/:orderId/cancel'),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard, auth_guards_1.AdminGuard),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, auth_decorators_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('orderId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, Object]),
    __metadata("design:returntype", Promise)
], OrdersController.prototype, "adminCancelOrder", null);
__decorate([
    (0, common_1.Post)('place-order'),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard, auth_guards_1.CustomerGuard),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    __param(0, (0, auth_decorators_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, orders_dto_1.PlaceOrderDto]),
    __metadata("design:returntype", Promise)
], OrdersController.prototype, "placeOrder", null);
__decorate([
    (0, common_1.Get)(),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard, auth_guards_1.CustomerGuard),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, auth_decorators_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], OrdersController.prototype, "getCustomerOrders", null);
__decorate([
    (0, common_1.Post)(':orderId/cancel'),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard, auth_guards_1.CustomerGuard),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, auth_decorators_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('orderId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], OrdersController.prototype, "cancelOrder", null);
__decorate([
    (0, common_1.Get)(':orderId'),
    (0, common_1.UseGuards)(auth_guards_1.JwtAuthGuard, auth_guards_1.CustomerGuard),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, auth_decorators_1.CurrentUser)()),
    __param(1, (0, common_1.Param)('orderId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], OrdersController.prototype, "getOrderDetails", null);
exports.OrdersController = OrdersController = __decorate([
    (0, common_1.Controller)('orders'),
    __metadata("design:paramtypes", [orders_service_1.OrdersService])
], OrdersController);
//# sourceMappingURL=orders.controller.js.map