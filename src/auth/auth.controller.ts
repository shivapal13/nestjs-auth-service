import { Controller, Body, Post, HttpCode, HttpStatus,Headers, Ip, UseGuards,Get, Req} from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuards } from '../common/guards/jwt-auth.guards';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { EnableTwoFactorDto,LoginTwoFactorDto } from './dto/two-factor.dto';
import { ForgotPassworDto ,ResetPasswordDto} from './dto/forgot-password.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';
import { Role } from '@prisma/client';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';;
import { GoogleAuthGuard } from '../common/guards/google-auth.guards';
import type { Request } from 'express';


@Controller('auth')
export class AuthController {
constructor(private readonly authService: AuthService) {}

@Post('register')
async register(@Body() dto: RegisterDto) {
  return this.authService.register(dto);
}

@HttpCode(HttpStatus.OK)
@Post('login')
async login(
  @Body() dto: LoginDto,
  @Headers('userAgent') userAgent: string,
  @Ip() ipAddress: string,               
) {
  return this.authService.login(dto, userAgent, ipAddress);
}

@UseGuards(JwtAuthGuards)
@Get('me')
async getprofile(@CurrentUser() user:any){
  return{
    message:"profile retrieved successfully",
    user,
  };
}

@HttpCode(HttpStatus.OK)
@Post('refresh-token')

async refreshToken(@Body() dto:RefreshTokenDto,
  @Headers('userAgent') userAgent:string,
  @Ip() ipAddress:string
){
  return this.authService.refreshToken(dto,userAgent,ipAddress);
}


@UseGuards(JwtAuthGuards)    
@HttpCode(HttpStatus.OK)    
@Post('logout')
async logout(@CurrentUser('userId') userId:string ,@Body() dto:RefreshTokenDto ){
  return await this.authService.logout(dto.refreshToken,userId)
}

@HttpCode(HttpStatus.OK)
@UseGuards(JwtAuthGuards)
@Post('logout-all')
async logoutAll(@CurrentUser('userId') userId:string){
  return await this.authService.logoutAll(userId)
}

@UseGuards(JwtAuthGuards)
@Get('sessions')
async getSessions(@CurrentUser('userId') userId: string) {
  return this.authService.getActiveSessions(userId);
}

@UseGuards(JwtAuthGuards)
@Post('generate/2fa')
async generateTwoFactorSecret(@CurrentUser('userId') userId: string) {
  return this.authService.generateTwoFactorSecret(userId);
}

@UseGuards(JwtAuthGuards)
@HttpCode(HttpStatus.OK)
@Post('enable/2fa')
async enableTwoFactor(@CurrentUser('userId') userId:string, @Body() dto:EnableTwoFactorDto){
  return this.authService.enableTwoFactor(userId,dto);
}

@HttpCode(HttpStatus.OK)
@Post('login/2fa')

async loginTwoFactor(@Body() dto:LoginTwoFactorDto,
@Headers('userAgent') userAgent:string,
@Ip() ipAddress:string,
){

  return this.authService.loginTwoFactor(dto,userAgent,ipAddress)
}

@HttpCode(HttpStatus.OK)
@Post('forgot-password')
async forgotpassword(@Body() dto:ForgotPassworDto){
  return this.authService.forgotPasword(dto)

}

@HttpCode(HttpStatus.OK)
@Post('reset-password')
async resetpassword(@Body() dto:ResetPasswordDto){
  return this.authService.Resetpassword(dto)
}

@UseGuards(JwtAuthGuards)
@Post('send-verification')

async sendVerification(@CurrentUser('userId') userId:string){
 return this.authService.SendVerificationToken(userId)
}

@UseGuards(JwtAuthGuards)
@Post('verify-email')
async verifyEmail(@Body() dto:VerifyEmailDto){
  return this.authService.VerifyEmail(dto)
}

@UseGuards(JwtAuthGuards,RolesGuard)
@Roles(Role.ADMIN,Role.MANAGER)
@Get('admin-only')
async getAdminData(@CurrentUser() user:any){
  return{"message":"welcome ADMIN/MANAGER!!",
    user
  };
}
@Get('google')
@UseGuards(GoogleAuthGuard)
async googleAuth(){}


@Get('google/callback')
@UseGuards(GoogleAuthGuard)
async googleAuthRedirect(
  @Req() req:Request ,
  @Headers('userAgent') userAgent:string,
  @Ip() ipAddress:string){
    return this.authService.validateGoogleUser(req.user as any,userAgent,ipAddress)

}

}