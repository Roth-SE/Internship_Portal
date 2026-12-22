import { IsEmail, IsNotEmpty, IsString, MinLength, Matches } from 'class-validator';

export class CreateUserDto {
  @IsEmail()
  @IsNotEmpty()
  @Matches(/@itc\.edu\.kh$/i, {
    message: 'Email must be an @itc.edu.kh address',
  })
  email: string;

  @IsString()
  @MinLength(6)
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).+$/, {
    message: 'New password must contain at least one letter and one number',
  })
  password: string;

  @IsString()
  @IsNotEmpty()
  name: string;

  // `role` intentionally omitted so clients cannot self-assign ADMIN (defaults to STUDENT in Prisma)
}
