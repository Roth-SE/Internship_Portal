import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { CreditStatus } from '../../generated/prisma/enums.js';
import { CreateApplicationDto } from './create-application.dto';

export class UpdateApplicationDto extends PartialType(CreateApplicationDto) {
  @ApiPropertyOptional({
    enum: CreditStatus,
    example: CreditStatus.APPROVED,
    description: 'Only ADMIN users can update creditStatus',
  })
  @IsOptional()
  @IsEnum(CreditStatus)
  creditStatus?: CreditStatus;
}
