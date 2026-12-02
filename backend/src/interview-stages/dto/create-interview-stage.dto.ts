import { IsDateString, IsInt, IsNotEmpty, IsString } from 'class-validator';

export class CreateInterviewStageDto {
  @IsString()
  @IsNotEmpty()
  stageName: string;

  @IsDateString()
  scheduledDate: string;

  @IsInt()
  applicationId: number;
}