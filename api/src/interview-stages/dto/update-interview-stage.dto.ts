import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateInterviewStageDto } from './create-interview-stage.dto';

export class UpdateInterviewStageDto extends PartialType(
  OmitType(CreateInterviewStageDto, ['applicationId'] as const),
) {}
