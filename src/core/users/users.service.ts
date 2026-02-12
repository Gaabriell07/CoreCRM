// crm-backend/src/core/users/users.service.ts
import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User,UserRole } from './entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private userRepo: Repository<User>,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<User> {
    // Verificar que el email no exista
    const existing = await this.userRepo.findOne({
      where: { email: createUserDto.email }
    });

    if (existing) {
      throw new ConflictException('El email ya está registrado');
    }

    // Hash de la contraseña
    const passwordHash = await bcrypt.hash(createUserDto.password, 10);
    
    // Destructure password out to avoid spreading it into create
    const { password, ...userData } = createUserDto;

    const user = this.userRepo.create({
      ...userData,
      role: userData.role as UserRole, // Cast string to enum
      passwordHash,
    });

    // No devolver el password
    const savedUser = await this.userRepo.save(user);
    delete (savedUser as any).passwordHash;
    
    return savedUser;
  }

  async findByEmail(email: string): Promise<User | null> {
    return await this.userRepo.findOne({
      where: { email },
      relations: ['company']
    });
  }

  async findOne(id: string): Promise<User> {
    const user = await this.userRepo.findOne({
      where: { id },
      relations: ['company']
    });

    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    delete (user as any).passwordHash;
    return user;
  }

  async findByCompany(companyId: string): Promise<User[]> {
    const users = await this.userRepo.find({
      where: { companyId, isActive: true }
    });

    users.forEach(user => delete (user as any).passwordHash);
    return users;
  }
}