import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';

@Injectable()
export class CompanyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    const companyId = request.params.companyId || request.body?.companyId;

    if (!companyId) {
      return true;
    }

    if (user.companyId !== companyId) {
      throw new ForbiddenException(
        'No tienes acceso a los datos de esta empresa',
      );
    }

    return true;
  }
}
