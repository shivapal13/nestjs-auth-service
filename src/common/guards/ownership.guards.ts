import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../../prisma/prisma.service';
import { OWNERSHIP_KEY, OwnershipOptions } from '../decorators/ownership.decorator';
import { Role } from '@prisma/client';

@Injectable()
export class OwnershipGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const options = this.reflector.get<OwnershipOptions>(OWNERSHIP_KEY, context.getHandler());

    if (!options) {
      return true;
    }

    const req = context.switchToHttp().getRequest();
    const user = req.user;
    const paramKey = options.paramKey || 'id';
    const resourceId = req.params[paramKey];

    if (!user || !resourceId) {
      return true;
    }

    if (user.role && (user.roles.includes(Role.ADMIN) || user.role.includes(Role.SUPER_ADMIN))) {
      return true;
    }

   
    let record: any = null;
    if (options.model === 'customerRecord') {
      record = await this.prisma.customerRecord.findUnique({
        where: { id: resourceId },
      });
    }

    if (!record) {
      throw new NotFoundException('Requested resource does not exist');
    }

 
    if (record.ownerId !== user.userId) {
      throw new ForbiddenException('Access denied. You do not own this resource.');
    }

    return true;
  }
}