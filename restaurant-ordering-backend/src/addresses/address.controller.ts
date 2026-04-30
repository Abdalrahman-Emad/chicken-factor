import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { AddressService } from './address.service';
import { JwtAuthGuard, CustomerGuard } from '../auth/guards/auth.guards';
import { CurrentUser } from '../auth/decorators/auth.decorators';
import { CreateAddressDto, UpdateAddressDto, AddressResponseDto } from './dto/address.dto';

@Controller('addresses')
@UseGuards(JwtAuthGuard, CustomerGuard)
export class AddressController {
  constructor(private addressService: AddressService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  async getAddresses(@CurrentUser() user: any): Promise<AddressResponseDto[]> {
    return this.addressService.getAddresses(user.userId);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createAddress(
    @CurrentUser() user: any,
    @Body() dto: CreateAddressDto,
  ): Promise<AddressResponseDto> {
    return this.addressService.createAddress(user.userId, dto);
  }

  @Put(':addressId')
  @HttpCode(HttpStatus.OK)
  async updateAddress(
    @CurrentUser() user: any,
    @Param('addressId') addressId: string,
    @Body() dto: UpdateAddressDto,
  ): Promise<AddressResponseDto> {
    return this.addressService.updateAddress(user.userId, addressId, dto);
  }

  @Delete(':addressId')
  @HttpCode(HttpStatus.OK)
  async deleteAddress(
    @CurrentUser() user: any,
    @Param('addressId') addressId: string,
  ): Promise<{ message: string }> {
    return this.addressService.deleteAddress(user.userId, addressId);
  }

  @Put(':addressId/set-default')
  @HttpCode(HttpStatus.OK)
  async setDefaultAddress(
    @CurrentUser() user: any,
    @Param('addressId') addressId: string,
  ): Promise<AddressResponseDto> {
    return this.addressService.setDefaultAddress(user.userId, addressId);
  }
}