import { Injectable,
        ConflictException ,
        UnauthorizedException,
        ForbiddenException,
        BadRequestException
        
} 
from '@nestjs/common';
import { RegisterDto } from './dto/register.dto';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt'
import { UserStatus } from '@prisma/client';
import { JwtService } from '@nestjs/jwt';
import { LoginDto } from './dto/login.dto';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { EnableTwoFactorDto,LoginTwoFactorDto } from './dto/two-factor.dto';
import { ForgotPassworDto ,ResetPasswordDto} from './dto/forgot-password.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';
const QRCode=require('qrcode')
const authenticator=require('otplib')


@Injectable()
export class AuthService {
    constructor(private readonly prisma:PrismaService,
               private readonly jwtservice:JwtService,
               private readonly configservice:ConfigService
    ){}

    async register(dto:RegisterDto){

        const existingUser=await this.prisma.user.findUnique({
            where:{email:dto.email.toLowerCase()},
        });

        if (existingUser){
            throw new ConflictException('user with this email is already exists');
        }

        const saltrounds=10
        const passwordHash= await bcrypt.hash(dto.password,saltrounds);
        
        
       const user = await this.prisma.user.create({
        data: {
            email: dto.email.toLowerCase(),
            passwordHash,
            firstName: dto.firstName,
            lastName: dto.lastName,
            phone: dto.phone,
        },
        select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            role: true,
            status: true,
            created_at: true,
        },
        });
        return {
        message: 'User registered successfully',
        user,
};
    }

    async login(dto:LoginDto,userAgent,ipAddress){
        const user=await this.prisma.user.findUnique({
            where:{email:dto.email.toLowerCase()},
        })
        if(!user){
            throw new UnauthorizedException('Invalid email and password')
        }

        if(user.istwoFactorEnabled){
        return {
            isTwoFactorRequired:true,
            message:"Plz verify your 6 digit code generated in your Authenticator App"
        }
        }

        const isPasswordValid=await bcrypt.compare(dto.password,user.passwordHash);

        if(!isPasswordValid){
            throw new UnauthorizedException('Invalid email and password')
        }
        if(user.status==UserStatus.SUSPENDED){
            throw new ForbiddenException('your account has been suspended!')
        }

        const tokens=await this.generateTokens(user.id,user.email,user.role);

        await this.createSession(user.id,tokens.refreshToken,userAgent,ipAddress)

        return{
            "message":"Login successfully",
            user:{
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            roles: user.role,
            status: user.status,
        },
      tokens
        };
    }
    async generateTokens(userId:string,email:string,role:string[]){

        const payload={sub:userId,email,role};

        const [accessToken,refreshToken]= await Promise.all([
            this.jwtservice.signAsync(payload,{
                secret:this.configservice.get<string>('JWT_ACCESS_SECRET'),
                expiresIn:this.configservice.get<string>('JWT_ACCESS_EXPIRATION','15m') as any,
            }),

            this.jwtservice.signAsync({sub:userId},
                {
                    secret:this.configservice.get<string>('JWT_REFRESH_SECRET'),
                    expiresIn:this.configservice.get<string>('JWT_REFRESH_EXPIRATION','7d') as any,
                },
            ),
        ]);
        return {
            accessToken,refreshToken,
        };
    }

    async createSession(userId:string,refreshToken:string,userAgent?:string,ipAddress?:string){
        const tokenHash=crypto.createHash('sha256').update(refreshToken).digest('hex')

        const expireAt=new Date()
        expireAt.setDate(expireAt.getDate()+7);

        return this.prisma.session.create({
            data:{
                  userId,
                  tokenHash,
                  userAgent:userAgent||'Unknown device',
                  ipAddress:ipAddress||'Unknown IP',
                  expireAt
            },
        });
    }

    async refreshToken(dto:RefreshTokenDto,userAgent?:string,ipAddress?:string){
        try{
            const payload=await this.jwtservice.verifyAsync(dto.refreshToken,{
                secret:this.configservice.get<string>('JWT_REFRESH_SECRET'),
            });

            const tokenHash=crypto.createHash('sha256').update(dto.refreshToken).digest('hex');

            const session=await this.prisma.session.findUnique({
                where:{tokenHash},
                include:{user:true}
            });

            if(!session || session.isRevoked || session.expireAt < new Date()){
                throw new UnauthorizedException('session is expired')
            }

            if(session.user.status==UserStatus.SUSPENDED || session.user.deleted_at){
                throw new ForbiddenException('your account has been suspended')
            }
              await this.prisma.session.update({
                where:{id:session.id},
                data:{isRevoked:true}
              });

            const newTokens=await this.generateTokens(
                session.userId,
                session.user.email,
                session.user.role
            ) 
            
            await this.createSession(session.user.id,newTokens.refreshToken,userAgent,ipAddress)

        return {
        message: 'Tokens refreshed successfully',
        token: newTokens,
    };

}
    catch (error) {
    throw new UnauthorizedException('Invalid or expired refresh token');
  }
};

  async logout(userId:string,dto:RefreshTokenDto){
    const tokenHash = crypto.createHash('sha256').update(dto.refreshToken).digest('hex');

    await this.prisma.session.updateMany({
        where:{tokenHash,userId,isRevoked:false},
        data:{isRevoked:true}
    });
    return {"message":"Logged out successfully from this device"}
  }


 async logoutAll(userId: string) {
  await this.prisma.session.updateMany({
    where: { userId, isRevoked: false },
    data: { isRevoked: true },
  });
  return { message: 'Logged out successfully from all devices' };
}


async getActiveSessions(userId: string) {
  return this.prisma.session.findMany({
    where: { userId, isRevoked: false, expireAt: { gt: new Date() } },
    select: {
      id: true,
      userAgent: true,
      ipAddress: true,
      created_at: true,
      updated_at: true,
    },
    orderBy: { updated_at: 'desc' },
  });
}

  async generateTwoFactorSecret(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

 
    const secret = authenticator.generateSecret();
    const appName = 'NestAuthService';

    const otpauthUrl = `otpauth://totp/${encodeURIComponent(appName)}:${encodeURIComponent(user.email)}?secret=${secret}&issuer=${encodeURIComponent(appName)}`;

   
    await this.prisma.user.update({
      where: { id: userId },
      data: { twoFactorSecret: secret },
    });

    const qrCodeDataUrl = await QRCode.toDataURL(otpauthUrl);

    return {
      secret,
      qrCodeDataUrl,
    };
  }

  async enableTwoFactor(userId:string,dto:EnableTwoFactorDto){

    const user=await this.prisma.user.findUnique({
        where:{id:userId}
    })
    if(!user || !user.twoFactorSecret){
        throw new BadRequestException('plz generate the 2FA code')
    }

    const isvalid=authenticator.verify({
        token:dto.code,
        secret:user.twoFactorSecret
    });

    if(!isvalid){
        throw new BadRequestException('Invalid code plz try again!')
    }

    await this.prisma.user.update({
        where:{id:userId},
        data:{istwoFactorEnabled:true}
    });

    return {"message":"Two factor Authentication enabled successfully"}

  }

  async loginTwoFactor(dto:LoginTwoFactorDto,userAgent?:string,ipAddress?:string){
    const user=await this.prisma.user.findUnique({
        where:{email:dto.email.toLowerCase()},
    });

    if(!user || !user.istwoFactorEnabled || !user.twoFactorSecret){
        throw new UnauthorizedException('your 2FA not been enabled yet!')
    }

    const isValid=authenticator.verify({
        token:dto.code,
        secret:user.twoFactorSecret
    });

    if(!isValid){
        throw new UnauthorizedException("Invalid code, plz try again!")
    }

    const tokens=await this.generateTokens(user.id,user.email,user.role)
    await this.createSession(user.id,tokens.refreshToken,userAgent,ipAddress)
    
     return {
    message: '2FA login successful',
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      status: user.status,
    },
    tokens,
  };
}

async forgotPasword(dto:ForgotPassworDto){

    const user= await this.prisma.user.findUnique({
        where:{email:dto.email.toLowerCase()},
        select:{id:true}
    });

    if(!user){
        return {"message":"If the account exist we will sent back details soon!"}
    }

    const rawToken=crypto.randomBytes(32).toString('hex')
    const tokenHash=crypto.createHash('sha256').update(rawToken).digest("hex")

    const expiresAt=new Date();
    expiresAt.setHours(expiresAt.getHours()+1);
    
   await this.prisma.passwordResetToken.create({
    data:{
        userId:user.id,
        tokenHash,
        expiresAt
    }
   });

   return {
    message: 'Password reset token generated successfully',
    resetToken: rawToken,
  }

}
async Resetpassword(dto:ResetPasswordDto){


    const tokenHash = crypto.createHash('sha256').update(dto.token).digest('hex');

    const ResetToken=await this.prisma.passwordResetToken.findUnique({
        where:{tokenHash}
    });

    if (!ResetToken || ResetToken.isUsed || ResetToken.expiresAt < new Date()) {
    throw new BadRequestException('Not a valid reset token,plz try again');
  }

  const newPasswordHash=await bcrypt.hash(dto.newPassword,10)

  await this.prisma.user.update({
    where:{id:ResetToken.userId},
    data:{passwordHash:newPasswordHash},

  });

  await this.prisma.passwordResetToken.update({
    where:{id:ResetToken.id},
    data:{isUsed:true}
  });

  await this.prisma.session.updateMany({
    where:{userId:ResetToken.userId, isRevoked:false},
    data:{isRevoked:true}
  });

  return {"message":"Password reset successfully"}
}

async SendVerificationToken(userId:string){
    const user =await this.prisma.user.findUnique({
        where:{id:userId}
    });
    if(!user){
        throw new BadRequestException("user not found")
    }
    if(user.status==UserStatus.ACTIVE){
        return {"message":"Email is already verified"}
    }

    const rawtoken=crypto.randomBytes(32).toString('hex')
    const expiresAt=new Date();
    expiresAt.setHours(expiresAt.getHours()+24);

    await this.prisma.emailVerificationToken.create({
        data:{
            userId,
            token:rawtoken,
            expiresAt
        }
    });

    return {"mesage":"Verification token generated Successfully",
            VerificationToken:rawtoken
    };
}

async VerifyEmail(dto:VerifyEmailDto){
    const token=await this.prisma.emailVerificationToken.findUnique({
        where:{token:dto.token},
    });

    if(!token || token.isUsed || token.expiresAt<new Date()){
        throw new BadRequestException("Invalid token! plz enter a valid token")
    }
     await this.prisma.user.update({
        where:{id:token.userId},
            data:{
                status:UserStatus.ACTIVE,
                
            }
     });

     await this.prisma.emailVerificationToken.update({
        where:{id:token.id},
        data:{isUsed:true}
     });

     return {"message":"Email is verified successfully"}
}

async validateGoogleUser(
  googleUser: { email: string; firstName: string; lastName: string },
  userAgent: string,
  ipAddress: string,
) {

  let user = await this.prisma.user.findUnique({
    where: { email: googleUser.email.toLowerCase() },
  });

  if (!user) {
    user = await this.prisma.user.create({
      data: {
        email: googleUser.email.toLowerCase(),
        passwordHash: '',
        firstName: googleUser.firstName,
        lastName: googleUser.lastName,
        isEmailVerified: true, 
        status: UserStatus.ACTIVE,
      },
    });
  }

  if (user.status === UserStatus.SUSPENDED) {
    throw new ForbiddenException('Your account has been suspended.');
  }

  const tokens = await this.generateTokens(user.id, user.email, user.role);
  await this.createSession(user.id, tokens.refreshToken, userAgent, ipAddress);

  return {
    message: 'Google login successful',
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      status: user.status,
    },
    tokens,
  };
}
}