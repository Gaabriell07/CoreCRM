// crm-backend/src/modules/crm/customers/customers.controller.ts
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
} from '@nestjs/common';
import { CustomersService } from './customers.service';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { FilterCustomerDto } from './dto/filter-customer.dto';
import { JwtAuthGuard } from '../../../core/auth/guards/jwt-auth.guard';
import { CompanyGuard } from '../../../core/auth/guards/company.guard';
import { CurrentUser } from '../../../core/auth/decorators/current-user.decorator';

@Controller('customers')
@UseGuards(JwtAuthGuard, CompanyGuard)
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Post()
  create(
    @Body() createCustomerDto: CreateCustomerDto,
    @CurrentUser() user: any,
  ) {
    return this.customersService.create(createCustomerDto, user.id);
  }

  @Get()
  findAll(
    @CurrentUser() user: any,
    @Query() filters: FilterCustomerDto,
  ) {
    return this.customersService.findAll(user.companyId, filters);
  }

  @Get('stats')
  getStats(@CurrentUser() user: any) {
    return this.customersService.getStats(user.companyId);
  }

  @Get(':id')
  findOne(
    @Param('id') id: string,
    @CurrentUser() user: any,
  ) {
    return this.customersService.findOne(id, user.companyId);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateCustomerDto: UpdateCustomerDto,
    @CurrentUser() user: any,
  ) {
    return this.customersService.update(id, user.companyId, updateCustomerDto);
  }

  @Delete(':id')
  remove(
    @Param('id') id: string,
    @CurrentUser() user: any,
  ) {
    return this.customersService.remove(id, user.companyId);
  }
}