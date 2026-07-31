import { IsArray, IsEnum, IsNotEmpty } from 'class-validator';
import { Role, UserStatus } from '@prisma/client';

export class UpdateRolesDto {
  @IsArray()
  @IsEnum(Role, { each: true })
  role: Role[];
}

export class UpdateStatusDto {
  @IsEnum(UserStatus)
  @IsNotEmpty()
  status: UserStatus;
}