import { Injectable ,NotFoundException} from '@nestjs/common';
import { UpdateRolesDto,UpdateStatusDto } from '../auth/dto/update-user.dto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
    constructor(private prisma:PrismaService){}

    async updateRoles(userId:string,dto:UpdateRolesDto){
        return this.prisma.user.update({
            where:{id:userId},
            data:{role:dto.roles},
            select:{id:true,email:true,roles:true}
        });

    }

    async updateStatus(userId:string,dto:UpdateStatusDto){
        return this.prisma.user.update({
            where:{id:userId},
            data:{status:dto.status},
            select:{id:true,email:true,status:true},
        });
    }

    async selfDelete(userId:string){
        await this.prisma.user.update({
            where:{id:userId},
            data:{deleted_at:new Date()}
        });

        await this.prisma.session.updateMany({
            where:{userId,isRevoked:false},
            data:{isRevoked:true}
        });

        return {"message":"Account Deleted Successfully"}
    }
}
