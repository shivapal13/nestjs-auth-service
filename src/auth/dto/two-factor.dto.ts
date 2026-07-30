import { IsNotEmpty,IsString,Length,IsEmail } from "class-validator";


export class EnableTwoFactorDto{
  @IsString()
  @IsNotEmpty({ message: 'Code is required' })
  @Length(6, 6, { message: 'Code must be exactly 6 digits' })
  code: string;
}

export class LoginTwoFactorDto{
  @IsEmail()
  @IsNotEmpty()
  email: string;
  
  @IsString()
  @IsNotEmpty({ message: '2FA Code is required' })
  @Length(6, 6, { message: '2FA Code must be exactly 6 digits' })
  code: string;
}


