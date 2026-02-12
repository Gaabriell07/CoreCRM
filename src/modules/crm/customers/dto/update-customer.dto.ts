// crm-backend/src/modules/crm/customers/dto/update-customer.dto.ts
import { PartialType } from '@nestjs/mapped-types';
import { CreateCustomerDto } from './create-customer.dto';
import { IsUUID, IsOptional } from 'class-validator';

export class UpdateCustomerDto extends PartialType(CreateCustomerDto) {
  @IsUUID()
  @IsOptional()
  companyId?: string; // No debería cambiar, pero lo dejamos opcional
}