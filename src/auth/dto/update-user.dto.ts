import { IsArray, IsEnum, IsNotEmpty } from 'class-validator';
import { Role, UserStatus } from '@prisma/client';

export class UpdateRolesDto {
  @IsArray()
  @IsEnum(Role, { each: true })
  roles: Role[];
}

export class UpdateStatusDto {
  @IsEnum(UserStatus)
  @IsNotEmpty()
  status: UserStatus;
}