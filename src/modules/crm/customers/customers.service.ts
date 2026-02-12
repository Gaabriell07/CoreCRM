// crm-backend/src/modules/crm/customers/customers.service.ts
import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { Customer } from './entities/customer.entity';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { FilterCustomerDto } from './dto/filter-customer.dto';

@Injectable()
export class CustomersService {
  constructor(
    @InjectRepository(Customer)
    private customerRepo: Repository<Customer>,
  ) {}

  async create(createCustomerDto: CreateCustomerDto, userId: string): Promise<Customer> {
    const customer = this.customerRepo.create({
      ...createCustomerDto,
      createdBy: userId,
    });

    return await this.customerRepo.save(customer);
  }

  async findAll(companyId: string, filters: FilterCustomerDto) {
    const { search, status, city, country, page = 1, limit = 10 } = filters;

    const query = this.customerRepo.createQueryBuilder('customer')
      .where('customer.companyId = :companyId', { companyId });

    // Filtro de búsqueda
    if (search) {
      query.andWhere(
        '(customer.name ILIKE :search OR customer.email ILIKE :search OR customer.phone ILIKE :search)',
        { search: `%${search}%` }
      );
    }

    // Filtro por status
    if (status) {
      query.andWhere('customer.status = :status', { status });
    }

    // Filtro por ciudad
    if (city) {
      query.andWhere('customer.city = :city', { city });
    }

    // Filtro por país
    if (country) {
      query.andWhere('customer.country = :country', { country });
    }

    // Paginación
    const skip = (page - 1) * limit;
    query.skip(skip).take(limit);

    // Ordenar por fecha de creación (más recientes primero)
    query.orderBy('customer.createdAt', 'DESC');

    // Ejecutar consulta
    const [data, total] = await query.getManyAndCount();

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string, companyId: string): Promise<Customer> {
    const customer = await this.customerRepo.findOne({
      where: { id, companyId },
      relations: ['creator'],
    });

    if (!customer) {
      throw new NotFoundException('Cliente no encontrado');
    }

    return customer;
  }

  async update(
    id: string, 
    companyId: string, 
    updateCustomerDto: UpdateCustomerDto
  ): Promise<Customer> {
    const customer = await this.findOne(id, companyId);

    // Verificar que no se intente cambiar de empresa
    if (updateCustomerDto.companyId && updateCustomerDto.companyId !== companyId) {
      throw new ForbiddenException('No puedes cambiar el cliente a otra empresa');
    }

    Object.assign(customer, updateCustomerDto);
    return await this.customerRepo.save(customer);
  }

  async remove(id: string, companyId: string): Promise<void> {
    const customer = await this.findOne(id, companyId);
    await this.customerRepo.remove(customer);
  }

  async getStats(companyId: string) {
    const total = await this.customerRepo.count({
      where: { companyId },
    });

    const active = await this.customerRepo.count({
      where: { companyId, status: 'active' },
    });

    const prospects = await this.customerRepo.count({
      where: { companyId, status: 'prospect' },
    });

    const clients = await this.customerRepo.count({
      where: { companyId, status: 'client' },
    });

    return {
      total,
      active,
      prospects,
      clients,
    };
  }
}