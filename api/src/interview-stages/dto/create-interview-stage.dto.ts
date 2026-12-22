import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsInt, IsNotEmpty, IsString } from 'class-validator';

export class CreateInterviewStageDto {
  @ApiProperty({ example: 'Technical Interview' })
  @IsString()
  @IsNotEmpty()
  stageName: string;

  @ApiProperty({ example: '2026-12-28T03:00:00.000Z' })
  @IsDateString()
  scheduledDate: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  applicationId: number;
}
