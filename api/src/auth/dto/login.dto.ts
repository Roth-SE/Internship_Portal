import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'sokha.chan@itc.edu.kh' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: 'itc123' })
  @IsString()
  @IsNotEmpty()
  password: string;
}
