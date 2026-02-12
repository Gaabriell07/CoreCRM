// crm-backend/src/core/companies/companies.service.ts
import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Company } from './entities/company.entity';
import { CreateCompanyDto } from './dto/create-company.dto';

@Injectable()
export class CompaniesService {
  constructor(
    @InjectRepository(Company)
    private companyRepo: Repository<Company>,
  ) {}

  async create(createCompanyDto: CreateCompanyDto): Promise<Company> {
    // Verificar que el slug no exista
    const existing = await this.companyRepo.findOne({
      where: { slug: createCompanyDto.slug }
    });

    if (existing) {
      throw new ConflictException('El slug ya está en uso');
    }

    const company = this.companyRepo.create(createCompanyDto);
    return await this.companyRepo.save(company);
  }

  async findAll(): Promise<Company[]> {
    return await this.companyRepo.find({
      where: { isActive: true }
    });
  }

  async findOne(id: string): Promise<Company> {
    const company = await this.companyRepo.findOne({
      where: { id }
    });

    if (!company) {
      throw new NotFoundException('Empresa no encontrada');
    }

    return company;
  }

  async findBySlug(slug: string): Promise<Company> {
    const company = await this.companyRepo.findOne({
      where: { slug }
    });

    if (!company) {
      throw new NotFoundException('Empresa no encontrada');
    }

    return company;
  }
}