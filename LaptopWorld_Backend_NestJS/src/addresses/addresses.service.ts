import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Address } from './entities/address.entity';
import { UsersService } from '../users/users.service';
import { CreateAddressDto } from './dto/create-address.dto';
import { UpdateAddressDto } from './dto/update-address.dto';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';

@Injectable()
export class AddressesService {
  constructor(
    @InjectRepository(Address)
    private readonly addressRepository: Repository<Address>,
    private readonly usersService: UsersService,
  ) { }

  async findAll(userId: number, pagination: PaginationQueryDto = new PaginationQueryDto()) {
    const { page = 1, limit = 10 } = pagination;
    const [items, total] = await this.addressRepository.findAndCount({
      where: { user_id: userId },
      skip: (page - 1) * limit,
      take: limit,
      order: { address_id: 'DESC' },
    });
    return {
      success: true,
      data: {
        items,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async create(userId: number, dto: CreateAddressDto) {
    const user = await this.usersService.findOne(userId);
    if (dto.is_default) {
      await this.addressRepository.update(
        { user_id: userId },
        { is_default: false },
      );
    }
    const address = this.addressRepository.create({ ...dto, user_id: userId });
    return this.addressRepository.save(address);
  }

  async update(userId: number, addressId: number, dto: UpdateAddressDto) {
    const address = await this.findOne(userId, addressId);
    if (dto.is_default) {
      await this.addressRepository.update(
        { user_id: userId },
        { is_default: false },
      );
    }
    Object.assign(address, dto);
    return this.addressRepository.save(address);
  }

  async remove(userId: number, addressId: number) {
    const address = await this.findOne(userId, addressId);
    return this.addressRepository.remove(address);
  }

  async findOne(userId: number, addressId: number) {
    const address = await this.addressRepository.findOne({
      where: { address_id: addressId, user_id: userId },
    });
    if (!address) {
      throw new NotFoundException('Address not found');
    }
    return address;
  }

  async setDefaultAddress(userId: number, addressId: number) {
    // Verify address exists and belongs to user
    const address = await this.findOne(userId, addressId);
    
    // Set all addresses to non-default
    await this.addressRepository.update(
      { user_id: userId },
      { is_default: false },
    );
    
    // Set the specified address as default
    await this.addressRepository.update(
      { address_id: addressId, user_id: userId },
      { is_default: true },
    );
    
    return address;
  }
}
