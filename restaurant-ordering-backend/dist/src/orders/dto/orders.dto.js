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
exports.DashboardStatsDto = exports.PaginatedOrdersDto = exports.OrderListItemDto = exports.OrderResponseDto = exports.OrderItemResponseDto = exports.AdminOrderFiltersDto = exports.UpdateOrderStatusDto = exports.PlaceOrderDto = void 0;
const class_validator_1 = require("class-validator");
const client_1 = require("@prisma/client");
const class_transformer_1 = require("class-transformer");
class PlaceOrderDto {
    orderType;
    deliveryAddressId;
    scheduledFor;
    specialInstructions;
    paymentMethod;
}
exports.PlaceOrderDto = PlaceOrderDto;
__decorate([
    (0, class_validator_1.IsEnum)(client_1.OrderType),
    (0, class_validator_1.IsNotEmpty)({ message: 'Order type is required' }),
    __metadata("design:type", String)
], PlaceOrderDto.prototype, "orderType", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], PlaceOrderDto.prototype, "deliveryAddressId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], PlaceOrderDto.prototype, "scheduledFor", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], PlaceOrderDto.prototype, "specialInstructions", void 0);
__decorate([
    (0, class_validator_1.IsEnum)(client_1.PaymentMethod),
    (0, class_validator_1.IsNotEmpty)({ message: 'Payment method is required' }),
    __metadata("design:type", String)
], PlaceOrderDto.prototype, "paymentMethod", void 0);
class UpdateOrderStatusDto {
    status;
    notes;
}
exports.UpdateOrderStatusDto = UpdateOrderStatusDto;
__decorate([
    (0, class_validator_1.IsEnum)(client_1.OrderStatus),
    (0, class_validator_1.IsNotEmpty)({ message: 'Status is required' }),
    __metadata("design:type", String)
], UpdateOrderStatusDto.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateOrderStatusDto.prototype, "notes", void 0);
class AdminOrderFiltersDto {
    status;
    startDate;
    endDate;
    search;
    page;
    limit;
    sortBy;
    sortOrder;
}
exports.AdminOrderFiltersDto = AdminOrderFiltersDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(client_1.OrderStatus),
    __metadata("design:type", String)
], AdminOrderFiltersDto.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], AdminOrderFiltersDto.prototype, "startDate", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], AdminOrderFiltersDto.prototype, "endDate", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], AdminOrderFiltersDto.prototype, "search", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], AdminOrderFiltersDto.prototype, "page", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], AdminOrderFiltersDto.prototype, "limit", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], AdminOrderFiltersDto.prototype, "sortBy", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], AdminOrderFiltersDto.prototype, "sortOrder", void 0);
class OrderItemResponseDto {
    id;
    menuItem;
    variant;
    modifiers;
    quantity;
    unitPrice;
    subtotal;
    specialInstructions;
}
exports.OrderItemResponseDto = OrderItemResponseDto;
class OrderResponseDto {
    id;
    orderNumber;
    status;
    orderType;
    paymentMethod;
    paymentStatus;
    customer;
    items;
    pricing;
    deliveryAddress;
    timing;
    specialInstructions;
    appliedOffer;
    createdAt;
    updatedAt;
}
exports.OrderResponseDto = OrderResponseDto;
class OrderListItemDto {
    id;
    orderNumber;
    status;
    orderType;
    total;
    itemsCount;
    createdAt;
}
exports.OrderListItemDto = OrderListItemDto;
class PaginatedOrdersDto {
    orders;
    total;
    page;
    limit;
    totalPages;
}
exports.PaginatedOrdersDto = PaginatedOrdersDto;
class DashboardStatsDto {
    stats;
    revenue;
    recentOrders;
    topItems;
    ordersOverTime;
}
exports.DashboardStatsDto = DashboardStatsDto;
//# sourceMappingURL=orders.dto.js.map