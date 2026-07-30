import { IsString,IsNotEmpty } from "class-validator";

export class RefreshTokenDto{
    @IsNotEmpty()
    @IsString({message:'Refresh token is required'})
    refreshToken:string
}