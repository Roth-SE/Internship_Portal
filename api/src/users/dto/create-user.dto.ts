import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString, Matches, MinLength } from 'class-validator';

export class CreateUserDto {
  @ApiProperty({ example: 'bopha.keo@itc.edu.kh', description: 'Must end with @itc.edu.kh' })
  @IsEmail()
  @IsNotEmpty()
  @Matches(/@itc\.edu\.kh$/i, {
    message: 'Email must be an @itc.edu.kh address',
  })
  email: string;

  @ApiProperty({
    example: 'Student123',
    description: 'Minimum 6 characters; must contain at least one letter and one number',
  })
  @IsString()
  @MinLength(6)
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).+$/, {
    message: 'New password must contain at least one letter and one number',
  })
  password: string;

  @ApiProperty({ example: 'Bopha Keo' })
  @IsString()
  @IsNotEmpty()
  name: string;

  // `role` intentionally omitted so clients cannot self-assign ADMIN (defaults to STUDENT in Prisma)
}
