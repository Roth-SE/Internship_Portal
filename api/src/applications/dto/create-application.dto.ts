import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { HiringStatus } from '../../generated/prisma/enums.js';

export class CreateApplicationDto {
  @IsString()
  @IsNotEmpty()
  position: string;

  @IsInt()
  companyId: number;

  @IsOptional()
  @IsEnum(HiringStatus)
  status?: HiringStatus;

  // `creditStatus` intentionally omitted on create so students cannot self-approve (defaults to PENDING)

  @IsOptional()
  @IsString()
  academicTerm?: string;

  @IsOptional()
  @IsString()
  duration?: string;
}
