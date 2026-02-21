import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  create(@CurrentUser() user: any, @Body() createUserDto: CreateUserDto) {
    if (user.role !== 'admin') {
      throw new Error('Solo los administradores pueden crear usuarios');
    }

    return this.usersService.create({
      ...createUserDto,
      companyId: user.companyId,
    });
  }

  @Get()
  findAll(@CurrentUser() user: any) {
    return this.usersService.findByCompany(user.companyId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.usersService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @CurrentUser() user: any,
    @Body() updateUserDto: UpdateUserDto,
  ) {
    if (user.role !== 'admin') {
      throw new Error('Solo los administradores pueden editar usuarios');
    }

    return this.usersService.update(id, updateUserDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: any) {
    if (user.role !== 'admin') {
      throw new Error('Solo los administradores pueden eliminar usuarios');
    }

    return this.usersService.deactivate(id);
  }
}