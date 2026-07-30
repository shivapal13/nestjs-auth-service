import { IsString,IsNotEmpty } from "class-validator";

export class VerifyEmailDto{
    @IsNotEmpty({message:"plz enter your verification token"})
    @IsString()
    token:string
}