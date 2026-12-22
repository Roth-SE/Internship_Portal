import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { HiringStatus } from '../../generated/prisma/enums.js';

export class CreateApplicationDto {
  @ApiProperty({ example: 'Backend NestJS Intern' })
  @IsString()
  @IsNotEmpty()
  position: string;

  @ApiProperty({ example: 1, description: 'ID of an APPROVED company' })
  @IsInt()
  companyId: number;

  @ApiPropertyOptional({ enum: HiringStatus, example: HiringStatus.APPLIED })
  @IsOptional()
  @IsEnum(HiringStatus)
  status?: HiringStatus;

  // `creditStatus` intentionally omitted on create so students cannot self-approve (defaults to PENDING)

  @ApiPropertyOptional({ example: 'Semester 1 (2026–2027)' })
  @IsOptional()
  @IsString()
  academicTerm?: string;

  @ApiPropertyOptional({ example: '3 months' })
  @IsOptional()
  @IsString()
  duration?: string;
}
