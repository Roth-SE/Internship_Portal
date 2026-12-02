import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { CreditStatus, HiringStatus } from '../../generated/prisma/enums.js';

export class CreateApplicationDto {
  @IsString()
  @IsNotEmpty()
  position: string;

  @IsInt()
  userId: number;

  @IsInt()
  companyId: number;

  @IsOptional()
  @IsEnum(HiringStatus)
  status?: HiringStatus;

  @IsOptional()
  @IsEnum(CreditStatus)
  creditStatus?: CreditStatus;

  @IsOptional()
  @IsString()
  academicTerm?: string;
}