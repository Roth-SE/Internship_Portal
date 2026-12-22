import { IsString, MinLength, Matches} from 'class-validator';

export class ResetPasswordDto {
  @IsString()
  @MinLength(6)
  @Matches(/^(?=.*[A-Za-z])(?=.*\d).+$/, {
    message: 'New password must contain at least one letter and one number',
  })
  newPassword: string;
}
