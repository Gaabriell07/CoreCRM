// crm-backend/src/modules/crm/customers/dto/filter-customer.dto.ts
import { IsOptional, IsString, IsIn, IsNumber, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class FilterCustomerDto {
  @IsOptional()
  @IsString()
  search?: string; // Búsqueda por nombre, email, phone

  @IsOptional()
  @IsIn(['active', 'inactive', 'prospect', 'client'])
  status?: string;

  @IsOptional()
  @IsString()
  city?: string;

  @IsOptional()
  @IsString()
  country?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  limit?: number = 10;
}