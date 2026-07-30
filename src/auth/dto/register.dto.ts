import { IsEmail, IsEmpty, IsNotEmpty, IsOptional, IsString, MinLength } from 'class-validator';

export class RegisterDto{

@IsEmail({},{message:'invalid email format'})
@IsNotEmpty({message:'email is required'})
email:string;

@IsString()
@IsNotEmpty({ message: 'Password is required' })
@MinLength(8, { message: 'Password must be at least 8 characters long' })
password: string;

@IsString()
firstName: string;

@IsString()
lastName: string;

@IsString()
@IsOptional()
phone?: string;
}
