import { Patch, UseGuards,Param, Body ,Delete} from '@nestjs/common';
import { Controller } from '@nestjs/common';
import { UsersService } from './users.service';
import { UpdateRolesDto,UpdateStatusDto } from '../auth/dto/update-user.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { Role } from '@prisma/client';
import { JwtAuthGuards } from '../common/guards/jwt-auth.guards';
import { CurrentUser } from '../common/decorators/current-user.decorator';


@Controller('users')
export class UsersController {
    constructor(private readonly userService:UsersService){}


@UseGuards(JwtAuthGuards,RolesGuard)
@Roles(Role.SUPER_ADMIN)
@Patch('role/:id')

async updateRole(@Param('id') id:string,@Body() dto:UpdateRolesDto){
   return this.userService.updateRoles(id,dto)
}

@UseGuards(JwtAuthGuards,RolesGuard)
@Roles(Role.SUPER_ADMIN)
@Patch('status/:id')

async updateStatus(@Param('id') id:string, @Body() dto:UpdateStatusDto){
   return this.userService.updateStatus(id,dto)
}

@UseGuards(JwtAuthGuards)
@Delete('delete')

async deleteAccount(@CurrentUser("userId")  userId:string){
  return this.userService.selfDelete(userId)
}

}
