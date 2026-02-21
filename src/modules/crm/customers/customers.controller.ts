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
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import type { Response } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { CustomersService } from './customers.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { JwtAuthGuard } from '../../../core/auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../../core/auth/decorators/current-user.decorator';
import { ExportService } from '../../../common/services/export.service';

@Controller('customers')
@UseGuards(JwtAuthGuard)
export class CustomersController {
  constructor(
    private readonly customersService: CustomersService,
    private readonly exportService: ExportService,
  ) {}

  @Post()
  create(
    @CurrentUser() user: any,
    @Body() createCustomerDto: CreateCustomerDto,
  ) {
    return this.customersService.create(
      user.companyId,
      user.id,
      createCustomerDto,
    );
  }

  @Get()
  async findAll(@CurrentUser() user: any, @Query('search') search?: string) {
    return this.customersService.findAll(user.companyId, { search });
  }

  @Get('stats')
  getStats(@CurrentUser() user: any) {
    return this.customersService.getStats(user.companyId);
  }

  @Get('export/excel')
  async exportExcel(@CurrentUser() user: any, @Res() res: Response) {
    const customers = await this.customersService.findAll(user.companyId, {});

    const data = customers.data.map(customer => ({
      Nombre: customer.name,
      Email: customer.email || '',
      Teléfono: customer.phone || '',
      Dirección: customer.address || '',
      Ciudad: customer.city || '',
      País: customer.country || '',
      Estado: customer.status,
      Notas: customer.notes || '',
      'Fecha de Creación': new Date(customer.createdAt).toLocaleDateString('es-PE'),
    }));

    const buffer = this.exportService.toExcel(data, 'clientes');

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=clientes.xlsx');
    res.send(buffer);
  }

  @Get('export/csv')
  async exportCSV(@CurrentUser() user: any, @Res() res: Response) {
    const customers = await this.customersService.findAll(user.companyId, {});

    const data = customers.data.map(customer => ({
      Nombre: customer.name,
      Email: customer.email || '',
      Teléfono: customer.phone || '',
      Dirección: customer.address || '',
      Ciudad: customer.city || '',
      País: customer.country || '',
      Estado: customer.status,
      Notas: customer.notes || '',
      'Fecha de Creación': new Date(customer.createdAt).toLocaleDateString('es-PE'),
    }));

    const csv = this.exportService.toCSV(data);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=clientes.csv');
    res.send('\uFEFF' + csv);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.customersService.findOne(id, user.companyId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Body() updateCustomerDto: UpdateCustomerDto,
  ) {
    return this.customersService.update(id, user.companyId, updateCustomerDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: any) {
    return this.customersService.remove(id, user.companyId);
  }

  @Post('import/csv')
  @UseInterceptors(FileInterceptor('file'))
  async importCSV(
    @CurrentUser() user: any,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new Error('No se proporcionó archivo');
    }

    const csvContent = file.buffer.toString('utf-8');
    const rows = this.exportService.parseCSV(csvContent);

    const imported: any[] = [];
    const errors: { row: any; error: string }[] = [];

    for (const row of rows) {
      try {
        const customerDto: CreateCustomerDto = {
          name: row.Nombre || row.nombre || row.Name,
          email: row.Email || row.email,
          phone: row.Teléfono || row.telefono || row.Phone,
          address: row.Dirección || row.direccion || row.Address,
          city: row.Ciudad || row.ciudad || row.City,
          country: row.País || row.pais || row.Country,
          status: this.normalizeStatus(row.Estado || row.estado || row.Status),
          notes: row.Notas || row.notas || row.Notes,
        };

        if (!customerDto.name) {
          errors.push({ row, error: 'Nombre es requerido' });
          continue;
        }

        const customer = await this.customersService.create(
          user.companyId,
          user.id,
          customerDto,
        );
        imported.push(customer);
      } catch (error) {
        errors.push({ row, error: error.message });
      }
    }

    return {
      success: true,
      imported: imported.length,
      errors: errors.length,
      details: errors,
    };
  }

  private normalizeStatus(status: string): string {
    const normalized = (status || 'prospect').toLowerCase().trim();
    const validStatuses = ['prospect', 'client', 'active', 'inactive'];

    if (validStatuses.includes(normalized)) {
      return normalized;
    }

    const mappings: any = {
      'prospecto': 'prospect',
      'cliente': 'client',
      'activo': 'active',
      'inactivo': 'inactive',
      'lead': 'prospect',
    };

    return mappings[normalized] || 'prospect';
  }
}
