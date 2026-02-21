import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { DealsService } from './deals.service';
import { CreateDealDto } from './dto/create-deal.dto';
import { UpdateDealDto } from './dto/update-deal.dto';
import { JwtAuthGuard } from '../../../core/auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../../core/auth/decorators/current-user.decorator';
import { ExportService } from '../../../common/services/export.service';

@Controller('deals')
@UseGuards(JwtAuthGuard)
export class DealsController {
  constructor(
    private readonly dealsService: DealsService,
    private readonly exportService: ExportService,
  ) {}

  @Post()
  create(@CurrentUser() user: any, @Body() createDealDto: CreateDealDto) {
    return this.dealsService.create(user.companyId, user.id, createDealDto);
  }

  @Get()
  findAll(
    @CurrentUser() user: any,
    @Query('stage') stage?: string,
  ) {
    if (stage) {
      return this.dealsService.findByStage(user.companyId, stage);
    }
    return this.dealsService.findAll(user.companyId);
  }

  @Get('stats')
  getStats(@CurrentUser() user: any) {
    return this.dealsService.getStats(user.companyId);
  }

  @Get('export/excel')
  async exportExcel(@CurrentUser() user: any, @Res() res: Response) {
    const deals = await this.dealsService.findAll(user.companyId);

    const data = deals.map(deal => ({
      Título: deal.title,
      Cliente: deal.customer?.name || 'Sin cliente',
      Monto: deal.amount,
      Etapa: this.getStageLabel(deal.stage),
      Probabilidad: deal.probability + '%',
      'Fecha Esperada': deal.expectedCloseDate ? new Date(deal.expectedCloseDate).toLocaleDateString('es-PE') : '',
      'Fecha Real': deal.actualCloseDate ? new Date(deal.actualCloseDate).toLocaleDateString('es-PE') : '',
      Descripción: deal.description || '',
      Notas: deal.notes || '',
      'Fecha de Creación': new Date(deal.createdAt).toLocaleDateString('es-PE'),
    }));

    const buffer = this.exportService.toExcel(data, 'deals');

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=deals.xlsx');
    res.send(buffer);
  }

  @Get('export/csv')
  async exportCSV(@CurrentUser() user: any, @Res() res: Response) {
    const deals = await this.dealsService.findAll(user.companyId);

    const data = deals.map(deal => ({
      Título: deal.title,
      Cliente: deal.customer?.name || 'Sin cliente',
      Monto: deal.amount,
      Etapa: this.getStageLabel(deal.stage),
      Probabilidad: deal.probability + '%',
      'Fecha Esperada': deal.expectedCloseDate ? new Date(deal.expectedCloseDate).toLocaleDateString('es-PE') : '',
      'Fecha Real': deal.actualCloseDate ? new Date(deal.actualCloseDate).toLocaleDateString('es-PE') : '',
      Descripción: deal.description || '',
      Notas: deal.notes || '',
      'Fecha de Creación': new Date(deal.createdAt).toLocaleDateString('es-PE'),
    }));

    const csv = this.exportService.toCSV(data);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=deals.csv');
    res.send('\uFEFF' + csv);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.dealsService.findOne(id, user.companyId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Body() updateDealDto: UpdateDealDto,
  ) {
    return this.dealsService.update(id, user.companyId, updateDealDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: any) {
    return this.dealsService.remove(id, user.companyId);
  }

  private getStageLabel(stage: string): string {
    const labels: any = {
      lead: 'Lead',
      proposal: 'Propuesta',
      negotiation: 'Negociación',
      won: 'Ganado',
      lost: 'Perdido',
    };
    return labels[stage] || stage;
  }
}