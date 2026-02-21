import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Deal } from './entities/deal.entity';
import { CreateDealDto } from './dto/create-deal.dto';
import { UpdateDealDto } from './dto/update-deal.dto';

@Injectable()
export class DealsService {
  constructor(
    @InjectRepository(Deal)
    private dealRepo: Repository<Deal>,
  ) {}

  async create(
    companyId: string,
    userId: string,
    createDealDto: CreateDealDto,
  ): Promise<Deal> {
    const deal = this.dealRepo.create({
      ...createDealDto,
      companyId,
      createdBy: userId,
    });

    return await this.dealRepo.save(deal);
  }

  async findAll(companyId: string): Promise<Deal[]> {
    return await this.dealRepo.find({
      where: { companyId },
      relations: ['customer', 'assignedUser'],
      order: { createdAt: 'DESC' },
    });
  }

  async findByStage(companyId: string, stage: string): Promise<Deal[]> {
    return await this.dealRepo.find({
      where: { companyId, stage },
      relations: ['customer', 'assignedUser'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string, companyId: string): Promise<Deal> {
    const deal = await this.dealRepo.findOne({
      where: { id, companyId },
      relations: ['customer', 'assignedUser', 'creator'],
    });

    if (!deal) {
      throw new NotFoundException('Deal no encontrado');
    }

    return deal;
  }

  async update(
    id: string,
    companyId: string,
    updateDealDto: UpdateDealDto,
  ): Promise<Deal> {
    const deal = await this.findOne(id, companyId);

    if (
      updateDealDto.stage &&
      (updateDealDto.stage === 'won' || updateDealDto.stage === 'lost') &&
      !deal.actualCloseDate
    ) {
      deal.actualCloseDate = new Date();
    }

    Object.assign(deal, updateDealDto);
    return await this.dealRepo.save(deal);
  }

  async remove(id: string, companyId: string): Promise<void> {
    const deal = await this.findOne(id, companyId);
    await this.dealRepo.remove(deal);
  }

  async getStats(companyId: string) {
    const total = await this.dealRepo.count({ where: { companyId } });

    const byStage = {
      lead: await this.dealRepo.count({
        where: { companyId, stage: 'lead' },
      }),
      proposal: await this.dealRepo.count({
        where: { companyId, stage: 'proposal' },
      }),
      negotiation: await this.dealRepo.count({
        where: { companyId, stage: 'negotiation' },
      }),
      won: await this.dealRepo.count({
        where: { companyId, stage: 'won' },
      }),
      lost: await this.dealRepo.count({
        where: { companyId, stage: 'lost' },
      }),
    };

    const valueByStage = await this.dealRepo
      .createQueryBuilder('deal')
      .select('deal.stage', 'stage')
      .addSelect('SUM(deal.amount)', 'total')
      .where('deal.companyId = :companyId', { companyId })
      .groupBy('deal.stage')
      .getRawMany();

    const totalValue = await this.dealRepo
      .createQueryBuilder('deal')
      .select('SUM(deal.amount)', 'total')
      .where('deal.companyId = :companyId', { companyId })
      .getRawOne();

    const wonValue = await this.dealRepo
      .createQueryBuilder('deal')
      .select('SUM(deal.amount)', 'total')
      .where('deal.companyId = :companyId', { companyId })
      .andWhere('deal.stage = :stage', { stage: 'won' })
      .getRawOne();

    return {
      total,
      byStage,
      valueByStage,
      totalValue: parseFloat(totalValue?.total || '0'),
      wonValue: parseFloat(wonValue?.total || '0'),
      conversionRate:
        total > 0 ? Math.round((byStage.won / total) * 100) : 0,
    };
  }
}