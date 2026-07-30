import { IsEmail,IsNotEmpty,IsString,MinLength } from "class-validator";

export class ForgotPassworDto{
    @IsEmail({},{message:"Invalid email format"})
    @IsNotEmpty({message:"Plz enter your email"})

    email:string
}

export class ResetPasswordDto{

     @IsNotEmpty({message:"Plz enter your reset token"})
     @IsString()
     token:string
     
    @IsString()
    @IsNotEmpty({message:"Plz enter the password"})
     @MinLength(8,{message:"password must contain 8 charaters"})
    
     newPassword:string

}