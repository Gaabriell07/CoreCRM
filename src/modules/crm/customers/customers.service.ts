import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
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

  async create(companyId: string, userId: string, createCustomerDto: CreateCustomerDto): Promise<Customer> {
    const customer = this.customerRepo.create({
      ...createCustomerDto,
      companyId,
      createdBy: userId,
    });

    return await this.customerRepo.save(customer);
  }

  async findAll(companyId: string, filters: FilterCustomerDto) {
    const { search, status, city, country, page = 1, limit = 10 } = filters;

    const query = this.customerRepo.createQueryBuilder('customer')
      .where('customer.companyId = :companyId', { companyId });

    if (search) {
      query.andWhere(
        '(customer.name ILIKE :search OR customer.email ILIKE :search OR customer.phone ILIKE :search)',
        { search: `%${search}%` }
      );
    }

    if (status) {
      query.andWhere('customer.status = :status', { status });
    }

    if (city) {
      query.andWhere('customer.city = :city', { city });
    }

    if (country) {
      query.andWhere('customer.country = :country', { country });
    }

    const skip = (page - 1) * limit;
    query.skip(skip).take(limit);

    query.orderBy('customer.createdAt', 'DESC');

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

    const inactive = await this.customerRepo.count({
      where: { companyId, status: 'inactive' }
    });

    const recent = await this.customerRepo.find({
      where: { companyId },
      order: { createdAt: 'DESC' },
      take: 5,
    });

    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const customersByMonth = await this.customerRepo
      .createQueryBuilder('customer')
      .select("TO_CHAR(customer.createdAt, 'YYYY-MM')", 'month')
      .addSelect('COUNT(*)', 'count')
      .where('customer.companyId = :companyId', { companyId })
      .andWhere('customer.createdAt >= :date', { date: sixMonthsAgo })
      .groupBy("TO_CHAR(customer.createdAt, 'YYYY-MM')")
      .orderBy("TO_CHAR(customer.createdAt, 'YYYY-MM')", 'ASC')
      .getRawMany();

    return {
      total,
      byStatus: {
        active,
        prospects,
        clients,
        inactive,
      },
      recent,
      byMonth: customersByMonth,
    };
  }
}