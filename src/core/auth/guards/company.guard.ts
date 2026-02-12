// crm-backend/src/core/auth/guards/company.guard.ts
import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';

@Injectable()
export class CompanyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    // Obtener companyId del parámetro o body
    const companyId = request.params.companyId || request.body?.companyId;

    if (!companyId) {
      return true; // Si no hay companyId en la petición, dejar pasar
    }

    // Verificar que el usuario pertenece a la empresa
    if (user.companyId !== companyId) {
      throw new ForbiddenException('No tienes acceso a los datos de esta empresa');
    }

    return true;
  }
}