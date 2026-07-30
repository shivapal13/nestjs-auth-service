import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../../prisma/prisma.service';
import { PERMISSIONS_KEY } from '../decorators/permission.decorator';
import { Role } from '@prisma/client';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }


    const { user } = context.switchToHttp().getRequest();

    if (!user) {
      throw new ForbiddenException('Access Denied!');
    }


    if (user.role && user.roles.includes(Role.SUPER_ADMIN)) {
      return true;
    }

    const userPermissions = await this.prisma.userPermission.findMany({
      where: { userId: user.userId },
      include: { permission: true },
    });

    const userPermissionNames = userPermissions.map((up) => up.permission.name);


    const hasAllPermissions = requiredPermissions.every((perm) =>
      userPermissionNames.includes(perm),
    );

    if (!hasAllPermissions) {
      throw new ForbiddenException(
        'Access Denied!'
      );
    }

    return true;
  }
}