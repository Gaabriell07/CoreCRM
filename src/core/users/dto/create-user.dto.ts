import {
  IsString,
  IsEmail,
  IsNotEmpty,
  MinLength,
  IsUUID,
  IsOptional,
  IsEnum,
  IsIn,
} from 'class-validator';

export class CreateUserDto {
  @IsUUID()
  @IsOptional()
  companyId?: string;

  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  password: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  firstName: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  lastName: string;

  @IsString()
  @IsOptional()
  @IsIn(['admin', 'user', 'viewer'])
  role?: string; // Cambiar de UserRole a string
}
